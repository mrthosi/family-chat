"""Phone notifications for new messages.

Family Chat never pushes to phones directly. It calls a notification script
(by default ``script.announce``) which owns routing, do-not-disturb, quiet
hours and logging. This module builds that call and handles the reply and
mark-as-read buttons of the notification.
"""

from __future__ import annotations

import logging
import time
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.util import slugify

from .const import (
    DELIVERY_NORMAL,
    DELIVERY_SILENT,
    DELIVERY_URGENT,
    EVENT_MOBILE_APP_SHARE,
    KIND_DIRECT,
    KIND_SYSTEM,
    KIND_WALL,
    NOTIFICATION_ACTION_READ,
    NOTIFICATION_ACTION_REPLY,
    NOTIFICATION_ACTION_SHARE,
    NOTIFICATION_BURST_SECONDS,
    NOTIFICATION_TAG_PREFIX,
    PANEL_URL_PATH,
    PUSH_IMAGE_TTL_SECONDS,
    URL_PUSH_IMAGE,
)
from .games import game_name
from .manager import ChatError, ChatManager
from .media import LinkSigner
from .store import Conversation

_LOGGER = logging.getLogger(__name__)

EVENT_NOTIFICATION_ACTION = "mobile_app_notification_action"

# Strings that end up on the phone. The UI itself is translated in the
# frontend; these are the few texts the backend has to produce.
STRINGS: dict[str, dict[str, str]] = {
    "en": {
        "photo": "📷 Photo",
        "video": "🎥 Video",
        "file": "📎 File",
        "wall": "Family wall",
        "reply": "Reply",
        "mark_read": "Mark as read",
        "share_title": "Share to Family Chat",
        "other_chat": "Other chat…",
        "game_invite": "🎲 {game}: let's play!",
        "game_join": "🎲 {game}: who's in? Tap to join",
    },
    "hu": {
        "photo": "📷 Fénykép",
        "video": "🎥 Videó",
        "file": "📎 Fájl",
        "wall": "Családi fal",
        "reply": "Válasz",
        "mark_read": "Olvasottnak jelöl",
        "share_title": "Megosztás a Family Chatbe",
        "other_chat": "Másik chat…",
        "game_invite": "🎲 {game}: játsszunk!",
        "game_join": "🎲 {game}: ki játszik? Csatlakozz!",
    },
}


def recipient_name(person_entity_id: str) -> str:
    """Return the recipient as the notification script expects it.

    ``script.announce`` addresses people by the object id of their person
    entity (``person.anna`` -> ``anna``); a full entity id is reported as an
    unknown target and nothing is sent.
    """
    return person_entity_id.partition(".")[2] or person_entity_id


def delivery_of(message: dict[str, Any]) -> str:
    """Return how a message should be announced."""
    return str((message.get("extra") or {}).get("delivery") or DELIVERY_NORMAL)


def shared_text(data: dict[str, Any]) -> str:
    """Build a message from a companion app share event (subject, text, url)."""
    text = str(data.get("text") or "").strip()
    url = str(data.get("url") or "").strip()
    subject = str(data.get("subject") or "").strip()
    if text:
        return text if not url or url in text else f"{text}\n{url}"
    if url:
        return f"{subject}\n{url}" if subject and subject not in url else url
    return subject


def strings_for(language: str | None) -> dict[str, str]:
    """Return notification strings for a language, falling back to English."""
    base = (language or "en").split("-")[0].lower()
    return STRINGS.get(base, STRINGS["en"])


def describe_attachments(attachments: list[dict[str, Any]], strings: dict[str, str]) -> str:
    """Return a short text for a message that has attachments."""
    if not attachments:
        return ""
    mime = attachments[0]["mime"]
    if mime.startswith("image/"):
        label = strings["photo"]
    elif mime.startswith("video/"):
        label = strings["video"]
    else:
        label = strings["file"]
    return f"{label} ×{len(attachments)}" if len(attachments) > 1 else label


class Notifier:
    """Sends notifications through the configured script."""

    def __init__(
        self,
        hass: HomeAssistant,
        manager: ChatManager,
        signer: LinkSigner,
        script_entity_id: str,
        clear_on_read: bool,
        dismiss_after_reply: bool = False,
    ) -> None:
        """Initialise the notifier."""
        self.hass = hass
        self.manager = manager
        self.signer = signer
        self.script_entity_id = script_entity_id
        self.clear_on_read = clear_on_read
        self.dismiss_after_reply = dismiss_after_reply
        # Conversations whose read was caused by a notification reply.
        self._keep_after_reply: set[tuple[str, str]] = set()
        # (user_id, conversation_id) -> time of the last notification
        self._last_sent: dict[tuple[str, str], float] = {}
        self._unsub: Any = None
        self._unsub_share: Any = None
        # share id -> notify service of the phone that shared it
        self._share_phones: dict[str, str] = {}

    @callback
    def async_start(self) -> None:
        """Hook into the manager and listen for notification buttons."""
        self.manager.message_listeners.append(self.async_on_message)
        self.manager.read_listeners.append(self.async_on_read)
        self.manager.share_closed_listeners.append(self._on_share_closed)
        self._unsub = self.hass.bus.async_listen(EVENT_NOTIFICATION_ACTION, self._async_on_action)
        self._unsub_share = self.hass.bus.async_listen(EVENT_MOBILE_APP_SHARE, self._async_on_share)

    @callback
    def async_stop(self) -> None:
        """Stop listening."""
        if self._unsub:
            self._unsub()
            self._unsub = None
        if self._unsub_share:
            self._unsub_share()
            self._unsub_share = None

    @property
    def _script(self) -> tuple[str, str] | None:
        domain, _, service = self.script_entity_id.partition(".")
        if not domain or not service:
            return None
        return domain, service

    @staticmethod
    def tag_for(conversation_id: str) -> str:
        """Return the notification tag of a conversation."""
        return f"{NOTIFICATION_TAG_PREFIX}{conversation_id}"

    def _title(self, conversation: Conversation, sender_id: str, strings: dict[str, str]) -> str:
        sender = self.manager.display_name(sender_id)
        if conversation.kind in (KIND_DIRECT, KIND_SYSTEM):
            return sender
        group = strings["wall"] if conversation.kind == KIND_WALL else (conversation.name or "")
        return f"{sender} ({group})" if group else sender

    def _image_url(self, message: dict[str, Any]) -> str | None:
        for attachment in message.get("attachments", []):
            if attachment["has_thumb"] or attachment["mime"] in ("image/jpeg", "image/png", "image/webp"):
                expires = int(time.time()) + PUSH_IMAGE_TTL_SECONDS
                return URL_PUSH_IMAGE.format(
                    attachment_id=attachment["id"],
                    expires=expires,
                    signature=self.signer.sign(attachment["id"], expires),
                )
        return None

    async def build_payload(
        self, conversation: Conversation, message: dict[str, Any], recipient_id: str
    ) -> dict[str, Any] | None:
        """Return the script data for one recipient, or None to skip."""
        participant = self.manager.participants.get(recipient_id)
        if participant is None:
            return None
        language = await self.manager.async_language_for(recipient_id)
        strings = strings_for(language)
        text = message["text"] or describe_attachments(message["attachments"], strings)
        if game := (message.get("extra") or {}).get("game"):
            key = "game_join" if game.get("lobby") else "game_invite"
            text = strings[key].format(game=game_name(game["type"], language))
        elif message["text"] and message["attachments"]:
            text = f"{describe_attachments(message['attachments'], strings)} {text}"
        key = (recipient_id, conversation.id)
        now = time.monotonic()
        in_burst = now - self._last_sent.get(key, -1e9) < NOTIFICATION_BURST_SECONDS
        self._last_sent[key] = now
        payload: dict[str, Any] = {
            "message": f"{self._title(conversation, message['sender_id'], strings)}: {text}",
            "notification_type": "chat_private"
            if conversation.kind in (KIND_DIRECT, KIND_SYSTEM)
            else "chat_group",
            "to": [recipient_name(participant.person_entity_id)],
            "speaker": False,
            "url": f"/{PANEL_URL_PATH}/{conversation.id}",
            "tag": self.tag_for(conversation.id),
            "alert_once": in_burst,
        }
        if conversation.kind != KIND_SYSTEM:
            payload["notification_actions"] = [
                {
                    "action": f"{NOTIFICATION_ACTION_REPLY}{conversation.id}",
                    "title": strings["reply"],
                    "behavior": "textInput",
                },
                {
                    "action": f"{NOTIFICATION_ACTION_READ}{conversation.id}",
                    "title": strings["mark_read"],
                },
            ]
        if image := self._image_url(message):
            payload["image"] = image
        delivery = delivery_of(message)
        if delivery == DELIVERY_SILENT:
            payload["silent"] = True
        elif delivery == DELIVERY_URGENT:
            payload["sos"] = True
            payload["alert_once"] = False
        return payload

    async def async_on_message(self, conversation: Conversation, message: dict[str, Any]) -> None:
        """Notify every member who is not the sender, not muted and not looking.

        Urgent messages also reach members who muted the conversation.
        """
        script = self._script
        if script is None or not self.hass.services.has_service(*script):
            _LOGGER.debug("Notification script %s is not available", self.script_entity_id)
            return
        urgent = delivery_of(message) == DELIVERY_URGENT
        for member in conversation.members.values():
            if (
                not member.active
                or (member.muted and not urgent)
                or member.user_id == message["sender_id"]
                or self.manager.is_viewing(member.user_id, conversation.id)
            ):
                continue
            payload = await self.build_payload(conversation, message, member.user_id)
            if payload is None:
                continue
            await self._call(script, payload)

    async def async_notify_quiet(
        self, conversation: Conversation, recipient_id: str, sender_id: str, text: str, tag: str
    ) -> bool:
        """Send a silent notification that opens the conversation (game events)."""
        script = self._script
        participant = self.manager.participants.get(recipient_id)
        if script is None or participant is None or not self.hass.services.has_service(*script):
            return False
        payload: dict[str, Any] = {
            "message": f"{self._title(conversation, sender_id, strings_for(None))}: {text}",
            "notification_type": "chat_private"
            if conversation.kind in (KIND_DIRECT, KIND_SYSTEM)
            else "chat_group",
            "to": [recipient_name(participant.person_entity_id)],
            "speaker": False,
            "url": f"/{PANEL_URL_PATH}/{conversation.id}",
            "tag": f"{NOTIFICATION_TAG_PREFIX}{tag}",
            "silent": True,
        }
        await self._call(script, payload)
        return True

    async def _call(self, script: tuple[str, str], payload: dict[str, Any]) -> None:
        try:
            await self.hass.services.async_call(*script, payload, blocking=False)
        except Exception:  # Delivery problems must not affect the chat.
            _LOGGER.exception("Calling %s failed", self.script_entity_id)

    @callback
    def async_on_read(self, conversation_id: str, user_id: str) -> None:
        """Remove the conversation's notification after it was read elsewhere."""
        if (user_id, conversation_id) in self._keep_after_reply:
            # Read through the Reply button: dismiss_after_reply decides.
            return
        key = (user_id, conversation_id)
        if key not in self._last_sent:
            return
        del self._last_sent[key]
        if self.clear_on_read:
            self._clear(user_id, conversation_id)

    @callback
    def _clear(self, user_id: str, conversation_id: str) -> None:
        """Ask the notification script to remove a conversation's notification."""
        script = self._script
        participant = self.manager.participants.get(user_id)
        if script is None or participant is None or not self.hass.services.has_service(*script):
            return
        self.hass.async_create_task(
            self._call(
                script,
                {
                    "message": "clear_notification",
                    "notification_type": "chat_private",
                    "to": [recipient_name(participant.person_entity_id)],
                    "speaker": False,
                    "tag": self.tag_for(conversation_id),
                },
            )
        )

    # -- sharing from other apps -------------------------------------------

    def _notify_service_for(self, device_id: str | None) -> str | None:
        """Return the notify service (without domain) of the phone that shared.

        The Android app sends its own registration id as ``device_id`` (the
        ``device_id`` of the mobile_app config entry, also the device registry
        identifier), not the device registry id. Accept both.
        """
        if not device_id:
            return None
        entries = [
            entry
            for entry in self.hass.config_entries.async_entries("mobile_app")
            if entry.data.get("device_id") == device_id
        ]
        if not entries:
            registry = dr.async_get(self.hass)
            device = registry.async_get(device_id) or registry.async_get_device(
                identifiers={("mobile_app", device_id)}
            )
            if device is not None:
                entries = [
                    entry
                    for entry_id in device.config_entries
                    if (entry := self.hass.config_entries.async_get_entry(entry_id)) is not None
                    and entry.domain == "mobile_app"
                ]
        for entry in entries:
            if name := entry.data.get("device_name"):
                service = f"mobile_app_{slugify(name)}"
                if self.hass.services.has_service("notify", service):
                    return service
        _LOGGER.debug("No notify service for shared content from device %s", device_id)
        return None

    def _conversation_label(self, conversation: dict[str, Any], user_id: str, strings: dict[str, str]) -> str:
        if conversation["kind"] == KIND_WALL:
            return strings["wall"]
        if conversation["kind"] == KIND_DIRECT:
            others = [m["user_id"] for m in conversation["members"] if m["user_id"] != user_id]
            return self.manager.display_name(others[0]) if others else "?"
        return conversation["name"] or "?"

    async def _async_on_share(self, event: Event) -> None:
        """Keep content shared to Home Assistant and ask on the phone where it goes."""
        user_id = event.context.user_id
        if not user_id or not self.manager.is_participant(user_id):
            return
        share = self.manager.async_add_share(
            user_id, shared_text(event.data), str(event.data.get("caller") or "") or None
        )
        if share is None:
            return
        service = self._notify_service_for(event.data.get("device_id"))
        if service is None:
            return
        self._share_phones[share["id"]] = service
        strings = strings_for(await self.manager.async_language_for(user_id))
        conversations = [
            c for c in await self.manager.async_list_conversations(user_id) if c["kind"] != KIND_SYSTEM
        ]
        conversations.sort(key=lambda c: c["updated_at"], reverse=True)
        actions: list[dict[str, Any]] = [
            {
                "action": f"{NOTIFICATION_ACTION_SHARE}{share['id']}_{c['id']}",
                "title": self._conversation_label(c, user_id, strings)[:40],
            }
            for c in conversations[:2]
        ]
        actions.append({"action": "URI", "title": strings["other_chat"], "uri": f"/{PANEL_URL_PATH}"})
        preview = share["text"] if len(share["text"]) <= 200 else f"{share['text'][:199]}…"
        await self._notify_phone(
            service,
            {
                "title": strings["share_title"],
                "message": preview,
                "data": {"tag": self._share_tag(share["id"]), "actions": actions},
            },
        )

    @staticmethod
    def _share_tag(share_id: str) -> str:
        return f"{NOTIFICATION_TAG_PREFIX}share_{share_id}"

    async def _notify_phone(self, service: str, data: dict[str, Any]) -> None:
        try:
            await self.hass.services.async_call("notify", service, data, blocking=False)
        except Exception:  # Delivery problems must not affect the chat.
            _LOGGER.exception("Calling notify.%s failed", service)

    @callback
    def _on_share_closed(self, user_id: str, share_id: str) -> None:
        """Remove the share notification once it was sent or dismissed."""
        service = self._share_phones.pop(share_id, None)
        if service is None:
            return
        self.hass.async_create_task(
            self._notify_phone(
                service, {"message": "clear_notification", "data": {"tag": self._share_tag(share_id)}}
            )
        )

    async def _async_on_action(self, event: Event) -> None:
        """Handle the Reply, Mark as read and share buttons."""
        action = str(event.data.get("action", ""))
        user_id = event.context.user_id
        if not user_id or not action.startswith(
            (NOTIFICATION_ACTION_REPLY, NOTIFICATION_ACTION_READ, NOTIFICATION_ACTION_SHARE)
        ):
            return
        try:
            if action.startswith(NOTIFICATION_ACTION_SHARE):
                share_id, _, conversation_id = action.removeprefix(NOTIFICATION_ACTION_SHARE).partition("_")
                await self.manager.async_send_share(user_id, share_id, conversation_id)
            elif action.startswith(NOTIFICATION_ACTION_REPLY):
                conversation_id = action.removeprefix(NOTIFICATION_ACTION_REPLY)
                await self._async_reply(user_id, conversation_id, str(event.data.get("reply_text") or ""))
            else:
                conversation_id = action.removeprefix(NOTIFICATION_ACTION_READ)
                await self.manager.async_mark_read(user_id, conversation_id)
        except ChatError as err:
            _LOGGER.warning("Ignoring notification action %s: %s", action, err)

    async def _async_reply(self, user_id: str, conversation_id: str, text: str) -> None:
        """Post a reply typed into the notification.

        By default the notification stays open so the person can keep
        replying (handy on a watch); with dismiss_after_reply it is removed.
        """
        key = (user_id, conversation_id)
        self._keep_after_reply.add(key)
        try:
            if text.strip():
                await self.manager.async_send_message(user_id, conversation_id, text)
            await self.manager.async_mark_read(user_id, conversation_id)
        finally:
            self._keep_after_reply.discard(key)
        if self.dismiss_after_reply:
            self._last_sent.pop(key, None)
            self._clear(user_id, conversation_id)
