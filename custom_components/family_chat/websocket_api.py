"""WebSocket commands used by the Family Chat panel."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import timedelta
import functools
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.components.http.auth import async_sign_path
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .const import (
    BUILTIN_THEMES,
    CONF_GREETINGS,
    CUSTOM_THEME_PREFIX,
    DEFAULT_PAGE_SIZE,
    DELIVERIES,
    DELIVERY_NORMAL,
    MAX_ATTACHMENTS_PER_MESSAGE,
    MAX_PAGE_SIZE,
    MAX_QUICK_MESSAGE_LENGTH,
    MAX_QUICK_MESSAGES,
    MAX_SEARCH_LENGTH,
    MAX_SEARCH_RESULTS,
    MAX_THEME_NAME_LENGTH,
    MAX_THEME_RADIUS,
    MEDIA_URL_TTL_SECONDS,
    THEME_PATTERNS,
    URL_MEDIA,
    URL_MEDIA_DOWNLOAD,
    URL_MEDIA_THUMB,
)
from .greetings import next_greeting
from .manager import ChatError
from .media import url_filename
from .models import FamilyChatData, get_data
from .phones import async_open_webview_settings, async_user_phones

_COLOR = vol.Match(r"^#[0-9a-f]{6}\Z")

# The look of a user-made theme; the client derives every other color from it.
THEME_STYLE_SCHEMA = vol.Schema(
    {
        vol.Required("accent"): _COLOR,
        vol.Required("header"): _COLOR,
        vol.Required("out"): _COLOR,
        # Second color of my bubbles, for a gradient; None: one color.
        vol.Required("out2"): vol.Any(None, _COLOR),
        vol.Required("in"): _COLOR,
        vol.Required("background"): _COLOR,
        vol.Required("pattern"): vol.In(THEME_PATTERNS),
        vol.Required("radius"): vol.All(int, vol.Range(min=0, max=MAX_THEME_RADIUS)),
    }
)

# id(connection) -> manager subscriber ids opened by that connection
_SUBSCRIPTIONS: dict[int, set[int]] = {}

Handler = Callable[
    [HomeAssistant, websocket_api.ActiveConnection, dict[str, Any], FamilyChatData],
    Awaitable[None],
]


def _chat_command(func: Handler) -> Callable[..., Any]:
    """Wrap a handler: look up runtime data and translate ChatError."""

    @functools.wraps(func)
    async def wrapper(
        hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
    ) -> None:
        data = get_data(hass)
        if data is None:
            connection.send_error(msg["id"], "not_loaded", "Family Chat is not loaded")
            return
        try:
            await func(hass, connection, msg, data)
        except ChatError as err:
            connection.send_error(msg["id"], err.code, str(err))

    return wrapper


def sign_attachments(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, message: dict[str, Any] | None
) -> dict[str, Any] | None:
    """Return a copy of a message with signed media URLs for this connection."""
    if not message or not message.get("attachments"):
        return message
    expiry = timedelta(seconds=MEDIA_URL_TTL_SECONDS)
    signed = []
    for attachment in message["attachments"]:
        item = dict(attachment)
        item["url"] = async_sign_path(
            hass,
            URL_MEDIA.format(attachment_id=attachment["id"]),
            expiry,
            refresh_token_id=connection.refresh_token_id,
        )
        item["download_url"] = async_sign_path(
            hass,
            URL_MEDIA_DOWNLOAD.format(
                attachment_id=attachment["id"], filename=url_filename(attachment["filename"])
            ),
            expiry,
            refresh_token_id=connection.refresh_token_id,
        )
        if attachment["has_thumb"]:
            item["thumb_url"] = async_sign_path(
                hass,
                URL_MEDIA_THUMB.format(attachment_id=attachment["id"]),
                expiry,
                refresh_token_id=connection.refresh_token_id,
            )
        signed.append(item)
    return {**message, "attachments": signed}


def _sign_conversation(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, conversation: dict[str, Any]
) -> dict[str, Any]:
    return {**conversation, "last_message": sign_attachments(hass, connection, conversation["last_message"])}


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """Register every command."""
    for command in (
        ws_bootstrap,
        ws_subscribe,
        ws_viewing,
        ws_list_conversations,
        ws_get_conversation,
        ws_list_messages,
        ws_search,
        ws_map,
        ws_send_share,
        ws_dismiss_share,
        ws_send_message,
        ws_nudge,
        ws_nudge_ack,
        ws_preview_greeting,
        ws_react,
        ws_edit_message,
        ws_delete_message,
        ws_forward_message,
        ws_mark_read,
        ws_typing,
        ws_open_direct,
        ws_create_group,
        ws_update_group,
        ws_leave_group,
        ws_delete_group,
        ws_mute,
        ws_hide,
        ws_clear_history,
        ws_mark_unread,
        ws_set_prefs,
        ws_save_theme,
        ws_delete_theme,
        ws_list_phones,
        ws_open_webview_settings,
    ):
        websocket_api.async_register_command(hass, command)


@websocket_api.websocket_command({vol.Required("type"): "family_chat/bootstrap"})
@websocket_api.async_response
@_chat_command
async def ws_bootstrap(hass, connection, msg, data: FamilyChatData) -> None:
    """Return the initial state for the panel."""
    result = await data.manager.async_bootstrap(connection.user.id)
    # Open polls stay in sight until they are closed.
    result["polls"] = await data.polls.async_open_for(connection.user.id, result["conversations"])
    result["conversations"] = [_sign_conversation(hass, connection, c) for c in result["conversations"]]
    result["games"] = data.games.catalog() if data.games is not None else []
    result["lists"] = data.lists.lists() if data.lists is not None else []
    result["list_seen"] = data.lists.seen_for(connection.user.id) if data.lists is not None else {}
    # A greeting whose fireworks this user has not seen yet.
    result["greeting"] = (
        await data.manager.async_unseen_greeting(connection.user.id) if data.options[CONF_GREETINGS] else None
    )
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/subscribe",
        vol.Optional("language"): vol.All(str, vol.Length(max=16)),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_subscribe(hass, connection, msg, data: FamilyChatData) -> None:
    """Stream live updates to the client."""
    msg_id = msg["id"]

    @callback
    def forward(payload: dict[str, Any]) -> None:
        if payload.get("type") in ("message", "message_updated"):
            payload = {**payload, "message": sign_attachments(hass, connection, payload["message"])}
        connection.send_message(websocket_api.event_message(msg_id, payload))

    language = msg.get("language")
    data.manager.ensure_participant(connection.user.id)
    if language:
        await data.manager.async_update_prefs(connection.user.id, {"language": language})
    # Confirm first so the client never sees events before the result.
    connection.send_result(msg_id)
    sub_id = data.manager.async_subscribe(connection.user.id, forward, language)
    key = id(connection)
    _SUBSCRIPTIONS.setdefault(key, set()).add(sub_id)

    @callback
    def unsubscribe() -> None:
        subs = _SUBSCRIPTIONS.get(key)
        if subs is not None:
            subs.discard(sub_id)
            if not subs:
                del _SUBSCRIPTIONS[key]
        data.manager.async_unsubscribe(sub_id)

    connection.subscriptions[msg_id] = unsubscribe


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/viewing",
        vol.Required("conversation_id"): vol.Any(None, str),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_viewing(hass, connection, msg, data: FamilyChatData) -> None:
    """Record which conversation is visible, to suppress its notifications."""
    for sub_id in _SUBSCRIPTIONS.get(id(connection), ()):
        data.manager.async_set_viewing(sub_id, msg["conversation_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "family_chat/conversations/list"})
@websocket_api.async_response
@_chat_command
async def ws_list_conversations(hass, connection, msg, data: FamilyChatData) -> None:
    """Return the user's conversations."""
    conversations = await data.manager.async_list_conversations(connection.user.id)
    connection.send_result(msg["id"], [_sign_conversation(hass, connection, c) for c in conversations])


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/conversations/get", vol.Required("conversation_id"): str}
)
@websocket_api.async_response
@_chat_command
async def ws_get_conversation(hass, connection, msg, data: FamilyChatData) -> None:
    """Return one conversation."""
    conversation = await data.manager.async_get_conversation(connection.user.id, msg["conversation_id"])
    connection.send_result(msg["id"], _sign_conversation(hass, connection, conversation))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/list",
        vol.Required("conversation_id"): str,
        vol.Optional("before_id"): vol.Coerce(int),
        vol.Optional("after_id"): vol.Coerce(int),
        vol.Optional("limit", default=DEFAULT_PAGE_SIZE): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=MAX_PAGE_SIZE)
        ),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_list_messages(hass, connection, msg, data: FamilyChatData) -> None:
    """Return a page of messages."""
    messages = await data.manager.async_list_messages(
        connection.user.id,
        msg["conversation_id"],
        msg.get("before_id"),
        msg.get("after_id"),
        msg["limit"],
    )
    connection.send_result(msg["id"], [sign_attachments(hass, connection, m) for m in messages])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/search",
        vol.Required("query"): vol.All(str, vol.Length(max=MAX_SEARCH_LENGTH)),
        vol.Optional("conversation_id"): vol.Any(None, str),
        vol.Optional("before_id"): vol.Coerce(int),
        vol.Optional("limit", default=DEFAULT_PAGE_SIZE): vol.All(
            vol.Coerce(int), vol.Range(min=1, max=MAX_SEARCH_RESULTS)
        ),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_search(hass, connection, msg, data: FamilyChatData) -> None:
    """Search messages; snippets mark matches with \\x02 and \\x03."""
    results = await data.manager.async_search(
        connection.user.id,
        msg["query"],
        msg.get("conversation_id"),
        msg.get("before_id"),
        msg["limit"],
    )
    connection.send_result(msg["id"], results)


@websocket_api.websocket_command({vol.Required("type"): "family_chat/map"})
@websocket_api.async_response
@_chat_command
async def ws_map(hass, connection, msg, data: FamilyChatData) -> None:
    """Return everyone's shared position and the zones, for the family map."""
    connection.send_result(msg["id"], data.manager.map_data(connection.user.id))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/shares/send",
        vol.Required("share_id"): str,
        vol.Required("conversation_id"): str,
        vol.Optional("text"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_send_share(hass, connection, msg, data: FamilyChatData) -> None:
    """Send content shared from another app to a conversation."""
    message = await data.manager.async_send_share(
        connection.user.id, msg["share_id"], msg["conversation_id"], msg.get("text")
    )
    connection.send_result(msg["id"], sign_attachments(hass, connection, message))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/shares/dismiss",
        vol.Required("share_id"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_dismiss_share(hass, connection, msg, data: FamilyChatData) -> None:
    """Drop content shared from another app."""
    data.manager.async_dismiss_share(connection.user.id, msg["share_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/send",
        vol.Required("conversation_id"): str,
        vol.Optional("text", default=""): str,
        vol.Optional("reply_to"): vol.Any(None, vol.Coerce(int)),
        vol.Optional("attachment_ids", default=list): vol.All(
            [str], vol.Length(max=MAX_ATTACHMENTS_PER_MESSAGE)
        ),
        vol.Optional("delivery", default=DELIVERY_NORMAL): vol.In(DELIVERIES),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_send_message(hass, connection, msg, data: FamilyChatData) -> None:
    """Send a message."""
    message = await data.manager.async_send_message(
        connection.user.id,
        msg["conversation_id"],
        msg["text"],
        msg.get("reply_to"),
        msg["attachment_ids"],
        msg["delivery"],
    )
    connection.send_result(msg["id"], sign_attachments(hass, connection, message))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/nudge",
        vol.Required("conversation_id"): str,
        vol.Required("user_id"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_nudge(hass, connection, msg, data: FamilyChatData) -> None:
    """Nudge a member of a conversation (a vibration on their phone)."""
    message = await data.manager.async_nudge(connection.user.id, msg["conversation_id"], msg["user_id"])
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/nudge/ack",
        vol.Required("conversation_id"): str,
        vol.Required("message_id"): vol.Coerce(int),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_nudge_ack(hass, connection, msg, data: FamilyChatData) -> None:
    """Answer a nudge with "here I am"."""
    message = await data.manager.async_nudge_ack(
        connection.user.id, msg["conversation_id"], msg["message_id"]
    )
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command({vol.Required("type"): "family_chat/greetings/preview"})
@websocket_api.async_response
@_chat_command
async def ws_preview_greeting(hass, connection, msg, data: FamilyChatData) -> None:
    """Return the next greeting for the caller's screen only; nothing is posted."""
    data.manager.ensure_participant(connection.user.id)
    connection.send_result(msg["id"], next_greeting(dt_util.now()))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/edit",
        vol.Required("conversation_id"): str,
        vol.Required("message_id"): vol.Coerce(int),
        vol.Required("text"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_edit_message(hass, connection, msg, data: FamilyChatData) -> None:
    """Edit an own message."""
    message = await data.manager.async_edit_message(
        connection.user.id, msg["conversation_id"], msg["message_id"], msg["text"]
    )
    connection.send_result(msg["id"], sign_attachments(hass, connection, message))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/delete",
        vol.Required("conversation_id"): str,
        vol.Required("message_id"): vol.Coerce(int),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_delete_message(hass, connection, msg, data: FamilyChatData) -> None:
    """Delete an own message for everyone."""
    message = await data.manager.async_delete_message(
        connection.user.id, msg["conversation_id"], msg["message_id"]
    )
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/forward",
        vol.Required("conversation_id"): str,
        vol.Required("message_id"): vol.Coerce(int),
        vol.Required("target_id"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_forward_message(hass, connection, msg, data: FamilyChatData) -> None:
    """Forward a message to another conversation."""
    message = await data.manager.async_forward_message(
        connection.user.id, msg["conversation_id"], msg["message_id"], msg["target_id"]
    )
    connection.send_result(msg["id"], sign_attachments(hass, connection, message))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/react",
        vol.Required("conversation_id"): str,
        vol.Required("message_id"): vol.Coerce(int),
        vol.Required("emoji"): vol.Any(None, str),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_react(hass, connection, msg, data: FamilyChatData) -> None:
    """Set or clear a reaction."""
    await data.manager.async_react(
        connection.user.id, msg["conversation_id"], msg["message_id"], msg["emoji"]
    )
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/read",
        vol.Required("conversation_id"): str,
        vol.Optional("message_id"): vol.Coerce(int),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_mark_read(hass, connection, msg, data: FamilyChatData) -> None:
    """Move the read pointer."""
    last_read = await data.manager.async_mark_read(
        connection.user.id, msg["conversation_id"], msg.get("message_id")
    )
    connection.send_result(msg["id"], {"last_read_id": last_read})


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/typing", vol.Required("conversation_id"): str}
)
@websocket_api.async_response
@_chat_command
async def ws_typing(hass, connection, msg, data: FamilyChatData) -> None:
    """Broadcast a typing indicator."""
    await data.manager.async_typing(connection.user.id, msg["conversation_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/direct/open", vol.Required("user_id"): str}
)
@websocket_api.async_response
@_chat_command
async def ws_open_direct(hass, connection, msg, data: FamilyChatData) -> None:
    """Open (or create) a direct conversation."""
    conversation = await data.manager.async_open_direct(connection.user.id, msg["user_id"])
    connection.send_result(msg["id"], _sign_conversation(hass, connection, conversation))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/groups/create",
        vol.Required("name"): str,
        vol.Required("members"): [str],
    }
)
@websocket_api.async_response
@_chat_command
async def ws_create_group(hass, connection, msg, data: FamilyChatData) -> None:
    """Create a group."""
    conversation = await data.manager.async_create_group(connection.user.id, msg["name"], msg["members"])
    connection.send_result(msg["id"], _sign_conversation(hass, connection, conversation))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/groups/update",
        vol.Required("conversation_id"): str,
        vol.Optional("name"): str,
        vol.Optional("add_members"): [str],
    }
)
@websocket_api.async_response
@_chat_command
async def ws_update_group(hass, connection, msg, data: FamilyChatData) -> None:
    """Rename a group or add members."""
    conversation = await data.manager.async_update_group(
        connection.user.id, msg["conversation_id"], msg.get("name"), msg.get("add_members")
    )
    connection.send_result(msg["id"], _sign_conversation(hass, connection, conversation))


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/groups/leave", vol.Required("conversation_id"): str}
)
@websocket_api.async_response
@_chat_command
async def ws_leave_group(hass, connection, msg, data: FamilyChatData) -> None:
    """Leave a group."""
    await data.manager.async_leave_group(connection.user.id, msg["conversation_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/groups/delete", vol.Required("conversation_id"): str}
)
@websocket_api.async_response
@_chat_command
async def ws_delete_group(hass, connection, msg, data: FamilyChatData) -> None:
    """Delete a group (administrators only)."""
    attachment_ids = await data.manager.async_delete_group(connection.user.id, msg["conversation_id"])
    await hass.async_add_executor_job(data.media.delete, attachment_ids)
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/conversations/mute",
        vol.Required("conversation_id"): str,
        vol.Required("muted"): bool,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_mute(hass, connection, msg, data: FamilyChatData) -> None:
    """Mute or unmute a conversation."""
    await data.manager.async_set_muted(connection.user.id, msg["conversation_id"], msg["muted"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/conversations/clear",
        vol.Required("conversation_id"): str,
        vol.Optional("everyone", default=False): bool,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_clear_history(hass, connection, msg, data: FamilyChatData) -> None:
    """Clear a chat's history for the caller, or for everyone (administrators only)."""
    if msg["everyone"]:
        await data.manager.async_clear_for_everyone(connection.user.id, msg["conversation_id"])
    else:
        await data.manager.async_clear_history(connection.user.id, msg["conversation_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/conversations/hide",
        vol.Required("conversation_id"): str,
        vol.Optional("hidden", default=True): bool,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_hide(hass, connection, msg, data: FamilyChatData) -> None:
    """Hide a conversation from the caller's list until the next message."""
    await data.manager.async_set_hidden(connection.user.id, msg["conversation_id"], msg["hidden"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/messages/unread",
        vol.Required("conversation_id"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_mark_unread(hass, connection, msg, data: FamilyChatData) -> None:
    """Flag a conversation as unread for the caller."""
    await data.manager.async_mark_unread(connection.user.id, msg["conversation_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/prefs/set",
        vol.Optional("theme"): vol.Any(
            vol.In(BUILTIN_THEMES), vol.Match(rf"^{CUSTOM_THEME_PREFIX}[0-9a-f]{{32}}\Z")
        ),
        # Canned messages for the composer's quick-send list; None resets to
        # the built-in defaults.
        # None follows the integration default.
        vol.Optional("share_location"): vol.Any(None, bool),
        # Keep photo metadata (EXIF) when sending; None follows the integration default.
        vol.Optional("keep_exif"): vol.Any(None, bool),
        # Message id of the last greeting whose animation was shown.
        vol.Optional("greeting_seen"): vol.All(int, vol.Range(min=0)),
        vol.Optional("quick_messages"): vol.Any(
            None,
            vol.All(
                [vol.All(cv.string, vol.Strip, vol.Length(min=1, max=MAX_QUICK_MESSAGE_LENGTH))],
                vol.Length(max=MAX_QUICK_MESSAGES),
            ),
        ),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_set_prefs(hass, connection, msg, data: FamilyChatData) -> None:
    """Store user preferences."""
    keys = ("theme", "quick_messages", "share_location", "keep_exif", "greeting_seen")
    changes = {k: v for k, v in msg.items() if k in keys}
    prefs = await data.manager.async_update_prefs(connection.user.id, changes)
    connection.send_result(msg["id"], prefs)


@websocket_api.websocket_command({vol.Required("type"): "family_chat/phones/list"})
@websocket_api.async_response
@_chat_command
async def ws_list_phones(hass, connection, msg, data: FamilyChatData) -> None:
    """List the caller's own Android phones."""
    data.manager.ensure_participant(connection.user.id)
    connection.send_result(
        msg["id"],
        [
            {key: phone[key] for key in ("id", "name", "model")}
            for phone in async_user_phones(hass, connection.user.id)
        ],
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/phones/webview_settings",
        vol.Required("phone_id"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_open_webview_settings(hass, connection, msg, data: FamilyChatData) -> None:
    """Open Android's WebView settings on one of the caller's own phones."""
    data.manager.ensure_participant(connection.user.id)
    await async_open_webview_settings(hass, connection.user.id, msg["phone_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/themes/save",
        # Missing: create a new theme.
        vol.Optional("theme_id"): str,
        vol.Required("name"): vol.All(cv.string, vol.Strip, vol.Length(min=1, max=MAX_THEME_NAME_LENGTH)),
        vol.Required("shared"): bool,
        vol.Required("style"): THEME_STYLE_SCHEMA,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_save_theme(hass, connection, msg, data: FamilyChatData) -> None:
    """Create or change one of the caller's themes."""
    theme = await data.manager.async_save_theme(
        connection.user.id, msg.get("theme_id"), msg["name"], msg["shared"], msg["style"]
    )
    connection.send_result(msg["id"], theme)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/themes/delete",
        vol.Required("theme_id"): str,
    }
)
@websocket_api.async_response
@_chat_command
async def ws_delete_theme(hass, connection, msg, data: FamilyChatData) -> None:
    """Delete one of the caller's themes."""
    await data.manager.async_delete_theme(connection.user.id, msg["theme_id"])
    connection.send_result(msg["id"])
