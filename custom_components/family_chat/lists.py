"""Shared lists: Home Assistant to-do lists shown as list chats.

The items live in the to-do entities themselves (shopping list, local to-do,
...), so the same list stays in step with the Home Assistant app, voice
assistants and automations. This module only adds what the chat needs on top:
no duplicates when adding, who added what, and an optional notification.

Nothing here is loaded unless at least one list is chosen in the options.
"""

from __future__ import annotations

import functools
import logging
import re
import time
from typing import Any
import unicodedata

from homeassistant.components import websocket_api
from homeassistant.const import ATTR_FRIENDLY_NAME, ATTR_SUPPORTED_FEATURES
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.storage import Store
import voluptuous as vol

from .const import (
    MAX_LIST_ITEM_LENGTH,
    MAX_LIST_ITEMS_PER_ADD,
    NOTIFICATION_BURST_SECONDS,
    NOTIFICATION_TAG_PREFIX,
    PANEL_URL_PATH,
)
from .manager import ChatError, ChatManager, Forbidden, InvalidInput, NotFound
from .models import FamilyChatData, get_data
from .notify import Notifier, recipient_name

_LOGGER = logging.getLogger(__name__)

TODO_DOMAIN = "todo"
STATUS_OPEN = "needs_action"
STATUS_DONE = "completed"

# homeassistant.components.todo.TodoListEntityFeature, kept here so that the
# todo integration does not have to be imported.
FEATURE_CREATE = 1
FEATURE_DELETE = 2
FEATURE_UPDATE = 4

RESULT_ADDED = "added"
RESULT_RESTORED = "restored"
RESULT_EXISTS = "exists"

# Which open items each person has seen, per list: {user_id: {entity_id: [uid]}}.
SEEN_STORAGE_KEY = "family_chat.list_seen"
SEEN_STORAGE_VERSION = 1
SEEN_SAVE_DELAY = 10
MAX_SEEN_UIDS = 1000

# "- milk", "• milk", "* milk", "1. milk", "[ ] milk"
_BULLET = re.compile(r"^\s*(?:[-–•*·]+|\d+[.)]|\[\s?[xX]?\s?\])\s*")
_SEPARATORS = re.compile(r"[\n,;]+")
_SHOPPING = re.compile(r"shop|bevás|bevas|grocer|einkauf", re.IGNORECASE)

NOTIFY_STRINGS: dict[str, dict[str, str]] = {
    "en": {"added": "{name} added: {items}"},
    "hu": {"added": "{name} felírta: {items}"},
}


def normalize(text: str) -> str:
    """Return the form two items are compared in: no case, accents or extra spaces."""
    decomposed = unicodedata.normalize("NFKD", text)
    stripped = "".join(char for char in decomposed if not unicodedata.combining(char))
    return " ".join(stripped.casefold().split())


def clean_item(text: str) -> str:
    """Tidy one item as typed: no bullet, single spaces, limited length."""
    text = _BULLET.sub("", text, count=1)
    return " ".join(text.split())[:MAX_LIST_ITEM_LENGTH].strip()


def split_items(text: str) -> list[str]:
    """Split typed text into items: one per line, comma or semicolon."""
    return [item for part in _SEPARATORS.split(text) if (item := clean_item(part))]


class ListService:
    """Reads and changes the chosen to-do lists for the chat."""

    def __init__(
        self,
        hass: HomeAssistant,
        manager: ChatManager,
        notifier: Notifier,
        entity_ids: list[str],
        notify: bool,
    ) -> None:
        """Initialise the service."""
        self.hass = hass
        self.manager = manager
        self.notifier = notifier
        self.entity_ids = list(dict.fromkeys(entity_ids))
        self.notify = notify
        # (user_id, entity_id) -> time of the last notification
        self._last_sent: dict[tuple[str, str], float] = {}
        self._seen_store: Store[dict[str, dict[str, list[str]]]] = Store(
            hass, SEEN_STORAGE_VERSION, SEEN_STORAGE_KEY
        )
        self._seen: dict[str, dict[str, list[str]]] = {}

    async def async_setup(self) -> None:
        """Load who has seen which items."""
        self._seen = await self._seen_store.async_load() or {}

    # -- unread -------------------------------------------------------------

    def seen_for(self, user_id: str) -> dict[str, list[str]]:
        """The open items a person has seen, for the lists that have a record.

        A list without a record has never been opened by them; the panel then
        counts everything on it as seen, so a new feature starts without badges.
        """
        own = self._seen.get(user_id, {})
        return {entity_id: own[entity_id] for entity_id in self.entity_ids if entity_id in own}

    def set_seen(self, user_id: str, entity_id: str, uids: list[str]) -> None:
        """Remember the open items a person has now seen, on all their devices."""
        self._check(user_id, entity_id)
        uids = list(dict.fromkeys(uids))[:MAX_SEEN_UIDS]
        self._seen.setdefault(user_id, {})[entity_id] = uids
        self._seen_store.async_delay_save(lambda: self._seen, SEEN_SAVE_DELAY)
        self.manager.send_to_user(user_id, {"type": "list_seen", "entity_id": entity_id, "uids": uids})

    def _mark_seen(self, user_id: str, entity_id: str, uids: list[str]) -> None:
        """Add items to what a person has seen (their own changes are never new to them)."""
        current = self._seen.get(user_id, {}).get(entity_id)
        if current is None:
            # Never opened: everything counts as seen there anyway.
            return
        self.set_seen(user_id, entity_id, [*current, *uids])

    # -- reading ----------------------------------------------------------

    def _features(self, entity_id: str) -> int:
        state = self.hass.states.get(entity_id)
        return int(state.attributes.get(ATTR_SUPPORTED_FEATURES, 0) or 0) if state else 0

    def name(self, entity_id: str) -> str:
        """Return the list's display name."""
        state = self.hass.states.get(entity_id)
        if state is not None and state.attributes.get(ATTR_FRIENDLY_NAME):
            return str(state.attributes[ATTR_FRIENDLY_NAME])
        return entity_id.partition(".")[2].replace("_", " ").capitalize()

    def icon(self, entity_id: str) -> str:
        """A cart for shopping lists, a clipboard for the others (as in the panel)."""
        return "🛒" if _SHOPPING.search(f"{entity_id} {self.name(entity_id)}") else "📋"

    def lists(self) -> list[dict[str, Any]]:
        """Describe the lists for the panel, in the order they were chosen."""
        result = []
        for entity_id in self.entity_ids:
            features = self._features(entity_id)
            result.append(
                {
                    "entity_id": entity_id,
                    "name": self.name(entity_id),
                    "available": self.hass.states.get(entity_id) is not None,
                    "can_add": bool(features & FEATURE_CREATE),
                    "can_update": bool(features & FEATURE_UPDATE),
                    "can_delete": bool(features & FEATURE_DELETE),
                }
            )
        return result

    def _check(self, user_id: str, entity_id: str, feature: int | None = None) -> None:
        if not self.manager.is_participant(user_id):
            raise Forbidden("not a participant")
        if entity_id not in self.entity_ids:
            raise NotFound("list")
        if self.hass.states.get(entity_id) is None:
            raise ChatError("unavailable", "the list is not available")
        if feature is not None and not self._features(entity_id) & feature:
            raise ChatError("not_supported", "this list does not support that")

    async def async_items(self, entity_id: str) -> list[dict[str, Any]]:
        """Return every item of a list, open and completed."""
        response = await self.hass.services.async_call(
            TODO_DOMAIN,
            "get_items",
            {"status": [STATUS_OPEN, STATUS_DONE]},
            target={"entity_id": entity_id},
            blocking=True,
            return_response=True,
        )
        return list((response or {}).get(entity_id, {}).get("items", []))

    async def _call(self, user_id: str, service: str, entity_id: str, data: dict[str, Any]) -> None:
        try:
            await self.hass.services.async_call(
                TODO_DOMAIN,
                service,
                data,
                target={"entity_id": entity_id},
                blocking=True,
                context=Context(user_id=user_id),
            )
        except (HomeAssistantError, vol.Invalid) as err:
            raise ChatError("list_failed", str(err) or "the list refused the change") from err

    # -- changing ---------------------------------------------------------

    async def async_add(self, user_id: str, entity_id: str, texts: list[str]) -> list[dict[str, Any]]:
        """Add items, never twice.

        An item that is already on the list (ignoring case, accents and extra
        spaces) is not added again: a completed one is put back on the list,
        an open one is reported as already there.
        """
        self._check(user_id, entity_id, FEATURE_CREATE)
        wanted: list[str] = []
        for text in texts:
            wanted.extend(split_items(text))
        if not wanted:
            raise InvalidInput("nothing to add")
        if len(wanted) > MAX_LIST_ITEMS_PER_ADD:
            raise InvalidInput("too many items")
        can_update = bool(self._features(entity_id) & FEATURE_UPDATE)
        existing: dict[str, dict[str, Any]] = {}
        for item in await self.async_items(entity_id):
            key = normalize(str(item.get("summary", "")))
            # Prefer an open item when the list itself already has duplicates.
            if key not in existing or item.get("status") == STATUS_OPEN:
                existing[key] = item
        results: list[dict[str, Any]] = []
        seen: set[str] = set()
        for text in wanted:
            key = normalize(text)
            if not key or key in seen:
                continue
            seen.add(key)
            found = existing.get(key)
            if found is not None and (found.get("status") == STATUS_OPEN or not can_update):
                # A completed item on a list that cannot reopen it counts as there.
                results.append({"item": found["summary"], "uid": found.get("uid"), "result": RESULT_EXISTS})
            elif found is not None:
                await self._call(
                    user_id, "update_item", entity_id, {"item": found["uid"], "status": STATUS_OPEN}
                )
                results.append({"item": found["summary"], "uid": found.get("uid"), "result": RESULT_RESTORED})
            else:
                await self._call(user_id, "add_item", entity_id, {"item": text})
                results.append({"item": text, "uid": None, "result": RESULT_ADDED})
        changed = [r["item"] for r in results if r["result"] != RESULT_EXISTS]
        if changed:
            keys = {normalize(item) for item in changed}
            mine = [
                str(item["uid"])
                for item in await self.async_items(entity_id)
                if item.get("uid") and normalize(str(item.get("summary", ""))) in keys
            ]
            self._mark_seen(user_id, entity_id, mine)
            await self._async_notify(user_id, entity_id, changed)
        return results

    async def async_set_status(self, user_id: str, entity_id: str, uid: str, done: bool) -> None:
        """Tick an item off, or put it back on the list."""
        self._check(user_id, entity_id, FEATURE_UPDATE)
        status = STATUS_DONE if done else STATUS_OPEN
        await self._call(user_id, "update_item", entity_id, {"item": uid, "status": status})
        if not done:
            self._mark_seen(user_id, entity_id, [uid])

    async def async_rename(self, user_id: str, entity_id: str, uid: str, text: str) -> str:
        """Rename an item, unless another item already has that name."""
        self._check(user_id, entity_id, FEATURE_UPDATE)
        new = clean_item(text)
        if not new:
            raise InvalidInput("empty item")
        key = normalize(new)
        for item in await self.async_items(entity_id):
            if item.get("uid") != uid and normalize(str(item.get("summary", ""))) == key:
                raise ChatError("exists", "already on the list")
        await self._call(user_id, "update_item", entity_id, {"item": uid, "rename": new})
        return new

    async def async_remove(self, user_id: str, entity_id: str, uids: list[str]) -> None:
        """Delete items."""
        self._check(user_id, entity_id, FEATURE_DELETE)
        if uids:
            await self._call(user_id, "remove_item", entity_id, {"item": uids})

    async def async_clear_completed(self, user_id: str, entity_id: str) -> None:
        """Delete every completed item."""
        self._check(user_id, entity_id, FEATURE_DELETE)
        await self._call(user_id, "remove_completed_items", entity_id, {})

    # -- notification -------------------------------------------------------

    async def _async_notify(self, user_id: str, entity_id: str, items: list[str]) -> None:
        """Tell the others quietly that something was added (when switched on)."""
        if not self.notify:
            return
        script = self.notifier.script_service
        if script is None or not self.hass.services.has_service(*script):
            return
        now = time.monotonic()
        name = self.manager.display_name(user_id)
        for participant in self.manager.participants.values():
            other = participant.user_id
            if other == user_id or self.manager.is_viewing(other, entity_id):
                continue
            language = await self.manager.async_language_for(other)
            strings = NOTIFY_STRINGS.get((language or "en").split("-")[0], NOTIFY_STRINGS["en"])
            key = (other, entity_id)
            in_burst = now - self._last_sent.get(key, -1e9) < NOTIFICATION_BURST_SECONDS
            self._last_sent[key] = now
            text = strings["added"].format(name=name, items=", ".join(items))
            await self.notifier.call_script(
                script,
                {
                    "message": f"{self.icon(entity_id)} {self.name(entity_id)}: {text}",
                    "notification_type": "chat_group",
                    "to": [recipient_name(participant.person_entity_id)],
                    "speaker": False,
                    "url": f"/{PANEL_URL_PATH}/{entity_id}",
                    "tag": f"{NOTIFICATION_TAG_PREFIX}list_{entity_id}",
                    "alert_once": in_burst,
                    "silent": True,
                },
            )


# -- WebSocket commands ---------------------------------------------------------


def _list_command(func: Any) -> Any:
    """Look up the list service and translate ChatError."""

    @functools.wraps(func)
    async def wrapper(
        hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
    ) -> None:
        data: FamilyChatData | None = get_data(hass)
        if data is None or data.lists is None:
            connection.send_error(msg["id"], "not_loaded", "Shared lists are off")
            return
        try:
            await func(hass, connection, msg, data.lists)
        except ChatError as err:
            connection.send_error(msg["id"], err.code, str(err))

    return wrapper


_ITEM_TEXT = vol.All(str, vol.Length(min=1, max=MAX_LIST_ITEM_LENGTH * MAX_LIST_ITEMS_PER_ADD))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/lists/add",
        vol.Required("entity_id"): str,
        vol.Required("items"): vol.All([_ITEM_TEXT], vol.Length(min=1, max=MAX_LIST_ITEMS_PER_ADD)),
    }
)
@websocket_api.async_response
@_list_command
async def ws_add(hass, connection, msg, lists: ListService) -> None:
    """Add items to a list, skipping duplicates."""
    results = await lists.async_add(connection.user.id, msg["entity_id"], msg["items"])
    connection.send_result(msg["id"], {"results": results})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/lists/update",
        vol.Required("entity_id"): str,
        vol.Required("uid"): str,
        vol.Exclusive("done", "change"): bool,
        vol.Exclusive("rename", "change"): vol.All(str, vol.Length(min=1, max=MAX_LIST_ITEM_LENGTH)),
    }
)
@websocket_api.async_response
@_list_command
async def ws_update(hass, connection, msg, lists: ListService) -> None:
    """Tick off, restore or rename an item."""
    if "rename" in msg:
        name = await lists.async_rename(connection.user.id, msg["entity_id"], msg["uid"], msg["rename"])
        connection.send_result(msg["id"], {"item": name})
    elif "done" in msg:
        await lists.async_set_status(connection.user.id, msg["entity_id"], msg["uid"], msg["done"])
        connection.send_result(msg["id"])
    else:
        connection.send_error(msg["id"], "invalid_format", "done or rename is required")


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/lists/remove",
        vol.Required("entity_id"): str,
        vol.Required("uids"): vol.All([str], vol.Length(min=1, max=500)),
    }
)
@websocket_api.async_response
@_list_command
async def ws_remove(hass, connection, msg, lists: ListService) -> None:
    """Delete items."""
    await lists.async_remove(connection.user.id, msg["entity_id"], msg["uids"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/lists/seen",
        vol.Required("entity_id"): str,
        vol.Required("uids"): vol.All([str], vol.Length(max=MAX_SEEN_UIDS)),
    }
)
@websocket_api.async_response
@_list_command
async def ws_seen(hass, connection, msg, lists: ListService) -> None:
    """Remember which open items the user has seen (the list's unread badge)."""
    lists.set_seen(connection.user.id, msg["entity_id"], msg["uids"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/lists/clear_completed", vol.Required("entity_id"): str}
)
@websocket_api.async_response
@_list_command
async def ws_clear_completed(hass, connection, msg, lists: ListService) -> None:
    """Delete the completed items."""
    await lists.async_clear_completed(connection.user.id, msg["entity_id"])
    connection.send_result(msg["id"])


@callback
def async_register_list_commands(hass: HomeAssistant) -> None:
    """Register the list commands (only when lists are switched on)."""
    for command in (ws_add, ws_update, ws_remove, ws_clear_completed, ws_seen):
        websocket_api.async_register_command(hass, command)
