"""Business logic for Family Chat.

Every operation that touches a conversation goes through
``_conversation_for`` which enforces membership. Nothing outside this module
talks to the store directly.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
import hashlib
import logging
import time
from typing import Any
import uuid

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import TrackStates, async_track_state_change_filtered

from .const import (
    BOT_NAME,
    BOT_USER_ID,
    CUSTOM_THEME_PREFIX,
    DEFAULT_PAGE_SIZE,
    DELIVERIES,
    DELIVERY_NORMAL,
    DELIVERY_SILENT,
    DELIVERY_URGENT,
    EDIT_WINDOW_SECONDS,
    EVENT_MESSAGE_RECEIVED,
    EVENT_REACTION,
    EVENT_READ,
    GREETING_TTL_SECONDS,
    KIND_BOT,
    KIND_DIRECT,
    KIND_GROUP,
    KIND_SYSTEM,
    KIND_WALL,
    MAX_ATTACHMENTS_PER_MESSAGE,
    MAX_GROUP_NAME_LENGTH,
    MAX_PAGE_SIZE,
    MAX_PENDING_SHARES,
    MAX_REACTION_LENGTH,
    MAX_SEARCH_LENGTH,
    MAX_SEARCH_RESULTS,
    MAX_TEXT_LENGTH,
    MAX_THEMES_PER_USER,
    NUDGE_COOLDOWN_SECONDS,
    SHARE_TTL_SECONDS,
    SIGNAL_UNREAD_CHANGED,
    SYSTEM_SENDER_ID,
    URGENT_COOLDOWN_SECONDS,
    WALL_CONVERSATION_ID,
)
from .media import MediaStore, new_attachment_id
from .store import ChatStore, Conversation, Member

_LOGGER = logging.getLogger(__name__)

# How long a typing indicator stays visible without a refresh.
TYPING_TTL = 6.0


class ChatError(Exception):
    """An error that is reported to the client with a code."""

    def __init__(self, code: str, message: str) -> None:
        """Initialise with a machine readable code."""
        super().__init__(message)
        self.code = code


class NotFound(ChatError):
    """The object does not exist or the user may not see it."""

    def __init__(self, what: str = "conversation") -> None:
        """Initialise."""
        super().__init__("not_found", f"{what} not found")


class Forbidden(ChatError):
    """The user may not perform this action."""

    def __init__(self, message: str = "not allowed") -> None:
        """Initialise."""
        super().__init__("forbidden", message)


class RateLimited(ChatError):
    """The action was repeated too soon."""

    def __init__(self, message: str, retry_after: int) -> None:
        """Initialise with the seconds until the action is allowed again."""
        super().__init__("rate_limited", message)
        self.retry_after = retry_after


class InvalidInput(ChatError):
    """The request is malformed."""

    def __init__(self, message: str) -> None:
        """Initialise."""
        super().__init__("invalid", message)


@dataclass(slots=True)
class Participant:
    """A Home Assistant user who can chat."""

    user_id: str
    name: str
    person_entity_id: str
    picture: str | None
    is_admin: bool
    # Current zone, only when the person shares their location:
    # {"state": raw person state, "zone": display name or None, "since": ts}
    location: dict[str, Any] | None = None

    def as_dict(self) -> dict[str, Any]:
        """Return a JSON-serialisable representation."""
        return {
            "user_id": self.user_id,
            "name": self.name,
            "person": self.person_entity_id,
            "picture": self.picture,
            "location": self.location,
        }


@dataclass(slots=True)
class Subscriber:
    """A connected client that receives live updates."""

    user_id: str
    send: Callable[[dict[str, Any]], None]
    viewing: str | None = None
    language: str | None = None


@dataclass(slots=True)
class _Runtime:
    subscribers: dict[int, Subscriber] = field(default_factory=dict)
    typing: dict[tuple[str, str], float] = field(default_factory=dict)
    next_subscriber_id: int = 1


def direct_key(user_a: str, user_b: str) -> str:
    """Return a stable key for the direct conversation of two users."""
    first, second = sorted((user_a, user_b))
    return hashlib.sha256(f"{first}|{second}".encode()).hexdigest()[:32]


class ChatManager:
    """Coordinates storage, permissions and live updates."""

    def __init__(
        self,
        hass: HomeAssistant,
        store: ChatStore,
        *,
        excluded_users: list[str] | None = None,
        system_name: str = "Home",
        media: MediaStore | None = None,
        share_location: bool = True,
        keep_exif: bool = False,
        urgent_senders: list[str] | None = None,
    ) -> None:
        """Initialise the manager."""
        self.hass = hass
        self.store = store
        self.media = media
        self.excluded_users = set(excluded_users or [])
        self.system_name = system_name
        self.share_location_default = share_location
        # Default for keeping photo metadata; each user can override it.
        self.keep_exif_default = keep_exif
        # Per-user override of share_location_default (None = default).
        self._share_overrides: dict[str, bool] = {}
        # Users who may send urgent messages; empty = administrators.
        self.urgent_senders = set(urgent_senders or [])
        self._last_urgent: dict[tuple[str, str], float] = {}
        # (sender, recipient) -> time of the last nudge
        self._last_nudge: dict[tuple[str, str], float] = {}
        # Nudge message ids already answered with "here I am"
        self._acked_nudges: set[int] = set()
        # Content shared from other apps, waiting for a conversation: id -> share.
        self._shares: dict[str, dict[str, Any]] = {}
        # Called after a share was sent or dismissed: (user_id, share_id)
        self.share_closed_listeners: list[Callable[[str, str], Any]] = []
        self.participants: dict[str, Participant] = {}
        self._rt = _Runtime()
        self._unsub_persons: Callable[[], None] | None = None
        # Called after a message is stored: (conversation, message, sender_id)
        self.message_listeners: list[Callable[[Conversation, dict[str, Any]], Any]] = []
        # Called after a read pointer moves: (conversation_id, user_id)
        self.read_listeners: list[Callable[[str, str], Any]] = []

    # -- lifecycle ---------------------------------------------------------

    async def async_start(self) -> None:
        """Load participants and make sure the family wall exists."""
        all_prefs = await self._run(self.store.all_prefs)
        self._share_overrides = {
            uid: bool(prefs["share_location"])
            for uid, prefs in all_prefs.items()
            if prefs.get("share_location") is not None
        }
        await self.async_refresh_participants()

        @callback
        def _persons_changed(event: Event) -> None:
            self.hass.async_create_task(self.async_refresh_participants())
            self._broadcast_location(event.data.get("entity_id"))

        self._unsub_persons = async_track_state_change_filtered(
            self.hass, TrackStates(False, set(), {"person"}), _persons_changed
        ).async_remove

    @callback
    def async_stop(self) -> None:
        """Stop listening for changes."""
        if self._unsub_persons:
            self._unsub_persons()
            self._unsub_persons = None
        self._rt.subscribers.clear()

    async def _run(self, func: Callable[..., Any], *args: Any) -> Any:
        return await self.hass.async_add_executor_job(func, *args)

    # -- participants ------------------------------------------------------

    async def async_refresh_participants(self) -> None:
        """Rebuild the participant list from person entities."""
        participants: dict[str, Participant] = {}
        for state in self.hass.states.async_all("person"):
            user_id = state.attributes.get("user_id")
            if not user_id or user_id in self.excluded_users:
                continue
            user = await self.hass.auth.async_get_user(user_id)
            if user is None or not user.is_active or user.system_generated:
                continue
            participants[user_id] = Participant(
                user_id=user_id,
                name=str(state.attributes.get("friendly_name") or user.name or "?"),
                person_entity_id=state.entity_id,
                picture=state.attributes.get("entity_picture"),
                is_admin=user.is_admin,
                location=self._zone_of(state) if self.shares_location(user_id) else None,
            )
        changed = participants.keys() != self.participants.keys() or any(
            p.as_dict() != self.participants[uid].as_dict()
            for uid, p in participants.items()
            if uid in self.participants
        )
        self.participants = participants
        await self._sync_wall()
        if changed:
            self._broadcast_all({"type": "participants", "participants": self.participants_list()})

    # -- location ----------------------------------------------------------

    def shares_location(self, user_id: str) -> bool:
        """Return True if the user's zone and position may be shown."""
        return self._share_overrides.get(user_id, self.share_location_default)

    def _zone_name(self, state_value: str) -> str | None:
        """Return a display name for a person state, or None if away/unknown."""
        if state_value == "home":
            home = self.hass.states.get("zone.home")
            return str(home.attributes.get("friendly_name") or home.name) if home else "Home"
        if state_value in ("not_home", "unknown", "unavailable", ""):
            return None
        return state_value

    def _zone_of(self, state: Any) -> dict[str, Any] | None:
        if state.state in ("unknown", "unavailable"):
            return None
        return {
            "state": state.state,
            "zone": self._zone_name(state.state),
            "since": state.last_changed.timestamp(),
        }

    def _broadcast_location(self, entity_id: str | None) -> None:
        """Tell open maps that someone moved."""
        for participant in self.participants.values():
            if participant.person_entity_id == entity_id:
                location = self.location_snapshot(participant.user_id)
                if location is not None and "lat" in location:
                    self._broadcast_all(
                        {"type": "location", "user_id": participant.user_id, "location": location}
                    )
                return

    def map_data(self, user_id: str) -> dict[str, Any]:
        """Return positions of everyone who shares their location, and the zones."""
        self._require_participant(user_id)
        people = []
        for participant in self.participants.values():
            location = self.location_snapshot(participant.user_id)
            if location is not None and "lat" in location:
                people.append({"user_id": participant.user_id, **location})
        zones = []
        for state in self.hass.states.async_all("zone"):
            lat = state.attributes.get("latitude")
            lon = state.attributes.get("longitude")
            if lat is None or lon is None:
                continue
            zones.append(
                {
                    "id": state.entity_id,
                    "name": str(state.attributes.get("friendly_name") or state.name),
                    "lat": round(float(lat), 6),
                    "lon": round(float(lon), 6),
                    "radius": float(state.attributes.get("radius") or 0),
                    "passive": bool(state.attributes.get("passive")),
                }
            )
        return {"people": people, "zones": zones}

    def location_snapshot(self, user_id: str) -> dict[str, Any] | None:
        """Return the sender's zone and GPS position for storing with a message."""
        participant = self.participants.get(user_id)
        if participant is None or not self.shares_location(user_id):
            return None
        state = self.hass.states.get(participant.person_entity_id)
        if state is None or state.state in ("unknown", "unavailable"):
            return None
        snapshot: dict[str, Any] = {
            "state": state.state,
            "zone": self._zone_name(state.state),
            "updated": state.last_updated.timestamp(),
        }
        lat = state.attributes.get("latitude")
        lon = state.attributes.get("longitude")
        if isinstance(lat, (int, float)) and isinstance(lon, (int, float)):
            snapshot["lat"] = round(float(lat), 6)
            snapshot["lon"] = round(float(lon), 6)
            accuracy = state.attributes.get("gps_accuracy")
            if isinstance(accuracy, (int, float)):
                snapshot["accuracy"] = round(float(accuracy))
        return snapshot

    def _with_location(self, user_id: str, extra: dict[str, Any] | None = None) -> dict[str, Any] | None:
        location = self.location_snapshot(user_id)
        if location is None:
            return extra
        return {**(extra or {}), "location": location}

    def participants_list(self) -> list[dict[str, Any]]:
        """Return participants as dicts, plus the virtual system sender."""
        result = [p.as_dict() for p in self.participants.values()]
        result.append(
            {"user_id": SYSTEM_SENDER_ID, "name": self.system_name, "person": None, "picture": None}
        )
        return result

    def is_participant(self, user_id: str) -> bool:
        """Return True if the user may use the chat."""
        return user_id in self.participants

    def display_name(self, user_id: str) -> str:
        """Return a user's display name."""
        if user_id == SYSTEM_SENDER_ID:
            return self.system_name
        if user_id == BOT_USER_ID:
            return BOT_NAME
        participant = self.participants.get(user_id)
        return participant.name if participant else "?"

    async def _sync_wall(self) -> None:
        """Make every participant an active member of the family wall."""
        wall = await self._run(self.store.get_conversation, WALL_CONVERSATION_ID)
        if wall is None:
            await self._run(
                lambda: self.store.create_conversation(
                    WALL_CONVERSATION_ID, KIND_WALL, None, None, list(self.participants)
                )
            )
            return
        for user_id in self.participants:
            member = wall.member(user_id)
            if member is None or not member.active:
                await self._run(self.store.add_member, WALL_CONVERSATION_ID, user_id)
        for user_id in wall.active_member_ids():
            if user_id not in self.participants:
                await self._run(self.store.remove_member, WALL_CONVERSATION_ID, user_id)

    # -- access control ----------------------------------------------------

    def ensure_participant(self, user_id: str) -> None:
        """Raise Forbidden unless the user may use the chat."""
        if not self.is_participant(user_id):
            raise Forbidden("user is not a chat participant")

    _require_participant = ensure_participant

    async def async_conversation_for(self, user_id: str, conversation_id: str) -> Conversation:
        """Return the conversation if the user is an active member (public alias)."""
        return await self._conversation_for(user_id, conversation_id)

    async def async_post(
        self, conversation: Conversation, sender_id: str, text: str, extra: dict[str, Any]
    ) -> dict[str, Any]:
        """Post a message with extra data on behalf of a feature module (games)."""
        return await self._post(conversation, sender_id, text, None, [], extra=extra)

    async def async_publish_update(self, conversation_id: str, message_id: int) -> dict[str, Any]:
        """Send a changed message to the members' clients."""
        return await self._publish_update(conversation_id, message_id)

    def send_to_user(self, user_id: str, payload: dict[str, Any]) -> None:
        """Send a live event to every client of a user."""
        self._send_to_user(user_id, payload)

    async def _conversation_for(self, user_id: str, conversation_id: str) -> Conversation:
        """Return the conversation if the user is an active member."""
        self._require_participant(user_id)
        conversation = await self._run(self.store.get_conversation, conversation_id)
        if conversation is None:
            raise NotFound()
        member = conversation.member(user_id)
        if member is None or not member.active:
            raise NotFound()
        return conversation

    # -- queries -----------------------------------------------------------

    async def async_bootstrap(self, user_id: str) -> dict[str, Any]:
        """Return everything the client needs to render its first screen."""
        self._require_participant(user_id)
        return {
            "me": user_id,
            "is_admin": self.participants[user_id].is_admin,
            "participants": self.participants_list(),
            "online": self.online_users(),
            "conversations": await self.async_list_conversations(user_id),
            "prefs": await self._run(self.store.get_prefs, user_id),
            "themes": await self.async_themes_for(user_id),
            "share_location_default": self.share_location_default,
            "keep_exif_default": self.keep_exif_default,
            "can_send_urgent": self.may_send_urgent(user_id),
            "shares": self.pending_shares(user_id),
        }

    async def async_list_conversations(self, user_id: str) -> list[dict[str, Any]]:
        """Return the user's conversations with unread counts and previews."""
        self._require_participant(user_id)

        def _load() -> list[dict[str, Any]]:
            unread = self.store.unread_counts(user_id)
            result = []
            for conversation in self.store.conversations_for_user(user_id):
                member = conversation.member(user_id)
                assert member is not None
                result.append(
                    self._conversation_dict(
                        conversation,
                        unread.get(conversation.id, 0),
                        self.store.last_message(conversation.id, member.visible_from),
                        member,
                    )
                )
            return result

        return await self._run(_load)

    async def async_get_conversation(self, user_id: str, conversation_id: str) -> dict[str, Any]:
        """Return a single conversation summary."""
        conversation = await self._conversation_for(user_id, conversation_id)
        member = conversation.member(user_id)
        assert member is not None
        unread = await self._run(self.store.unread_counts, user_id)
        last = await self._run(self.store.last_message, conversation_id, member.visible_from)
        return self._conversation_dict(conversation, unread.get(conversation_id, 0), last, member)

    def _conversation_dict(
        self,
        conversation: Conversation,
        unread: int,
        last_message: dict[str, Any] | None,
        me: Member,
    ) -> dict[str, Any]:
        return {
            "id": conversation.id,
            "kind": conversation.kind,
            "name": conversation.name,
            "created_by": conversation.created_by,
            "created_at": conversation.created_at,
            "updated_at": conversation.updated_at,
            "members": [m.as_dict() for m in conversation.members.values() if m.active],
            "unread": unread,
            "last_message": last_message,
            # Only the caller's own list state, never other members'.
            "hidden": me.hidden,
            "marked_unread": me.marked_unread,
        }

    async def async_list_messages(
        self,
        user_id: str,
        conversation_id: str,
        before_id: int | None = None,
        after_id: int | None = None,
        limit: int = DEFAULT_PAGE_SIZE,
    ) -> list[dict[str, Any]]:
        """Return a page of messages visible to the user."""
        conversation = await self._conversation_for(user_id, conversation_id)
        member = conversation.member(user_id)
        assert member is not None
        limit = max(1, min(limit, MAX_PAGE_SIZE))
        return await self._run(
            lambda: self.store.list_messages(conversation_id, member.visible_from, before_id, after_id, limit)
        )

    async def async_search(
        self,
        user_id: str,
        query: str,
        conversation_id: str | None = None,
        before_id: int | None = None,
        limit: int = DEFAULT_PAGE_SIZE,
    ) -> list[dict[str, Any]]:
        """Search the messages the user can see, newest first."""
        self._require_participant(user_id)
        if conversation_id is not None:
            await self._conversation_for(user_id, conversation_id)
        query = query.strip()[:MAX_SEARCH_LENGTH]
        limit = max(1, min(limit, MAX_SEARCH_RESULTS))
        return await self._run(lambda: self.store.search(user_id, query, conversation_id, before_id, limit))

    async def async_total_unread(self, user_id: str) -> int:
        """Return the total number of unread messages for a user."""
        counts = await self._run(self.store.unread_counts, user_id)
        return sum(counts.values())

    # -- conversations -----------------------------------------------------

    async def async_open_direct(self, user_id: str, other_id: str) -> dict[str, Any]:
        """Return the direct conversation with another user, creating it if needed."""
        self._require_participant(user_id)
        if other_id == user_id or not self.is_participant(other_id):
            raise InvalidInput("invalid direct chat partner")
        key = direct_key(user_id, other_id)
        conversation = await self._run(self.store.find_direct, key)
        if conversation is None:
            conversation = await self._run(
                lambda: self.store.create_conversation(
                    uuid.uuid4().hex, KIND_DIRECT, None, user_id, [user_id, other_id], key
                )
            )
            self._broadcast_conversation(conversation.id, conversation.active_member_ids())
        else:
            member = conversation.member(user_id)
            if member is not None and member.hidden:
                await self._run(self.store.set_hidden, conversation.id, user_id, False)
        return await self.async_get_conversation(user_id, conversation.id)

    async def async_create_group(self, user_id: str, name: str, member_ids: list[str]) -> dict[str, Any]:
        """Create a group; any participant may do this."""
        self._require_participant(user_id)
        name = self._clean_group_name(name)
        members = [user_id] + [m for m in member_ids if m != user_id]
        unknown = [m for m in members if not self.is_participant(m)]
        if unknown:
            raise InvalidInput("unknown members")
        if len(members) < 2:
            raise InvalidInput("a group needs at least two members")
        conversation = await self._run(
            lambda: self.store.create_conversation(uuid.uuid4().hex, KIND_GROUP, name, user_id, members)
        )
        self._broadcast_conversation(conversation.id, members)
        return await self.async_get_conversation(user_id, conversation.id)

    async def async_update_group(
        self,
        user_id: str,
        conversation_id: str,
        name: str | None = None,
        add_members: list[str] | None = None,
    ) -> dict[str, Any]:
        """Rename a group or add members; any member may do this."""
        conversation = await self._conversation_for(user_id, conversation_id)
        if conversation.kind != KIND_GROUP:
            raise Forbidden("only groups can be changed")
        if name is not None:
            await self._run(self.store.rename_conversation, conversation_id, self._clean_group_name(name))
        for new_member in add_members or []:
            if not self.is_participant(new_member):
                raise InvalidInput("unknown member")
            await self._run(self.store.add_member, conversation_id, new_member)
        updated = await self._run(self.store.get_conversation, conversation_id)
        self._broadcast_conversation(conversation_id, updated.active_member_ids())
        return await self.async_get_conversation(user_id, conversation_id)

    async def async_leave_group(self, user_id: str, conversation_id: str) -> None:
        """Leave a group. The family wall cannot be left."""
        conversation = await self._conversation_for(user_id, conversation_id)
        if conversation.kind != KIND_GROUP:
            raise Forbidden("only groups can be left")
        await self._run(self.store.remove_member, conversation_id, user_id)
        self._broadcast_conversation(conversation_id, conversation.active_member_ids())

    async def async_delete_group(self, user_id: str, conversation_id: str) -> list[str]:
        """Delete a group; admin only. Return attachment ids for cleanup."""
        conversation = await self._conversation_for(user_id, conversation_id)
        if not self.participants[user_id].is_admin:
            raise Forbidden("only an administrator can delete a group")
        if conversation.kind != KIND_GROUP:
            raise Forbidden("only groups can be deleted")
        attachment_ids = await self._run(self.store.delete_conversation, conversation_id)
        for member_id in conversation.active_member_ids():
            self._send_to_user(
                member_id, {"type": "conversation_removed", "conversation_id": conversation_id}
            )
        return attachment_ids

    async def async_set_muted(self, user_id: str, conversation_id: str, muted: bool) -> None:
        """Mute or unmute notifications for a conversation."""
        await self._conversation_for(user_id, conversation_id)
        await self._run(self.store.set_muted, conversation_id, user_id, muted)
        self._broadcast_conversation(conversation_id, [user_id])

    async def async_set_hidden(self, user_id: str, conversation_id: str, hidden: bool) -> None:
        """Hide a conversation from the user's list until the next message.

        Messages are kept and other members are not affected. The family wall
        cannot be hidden.
        """
        conversation = await self._conversation_for(user_id, conversation_id)
        if hidden and conversation.kind == KIND_WALL:
            raise Forbidden("the family wall cannot be hidden")
        await self._run(self.store.set_hidden, conversation_id, user_id, hidden)
        self._broadcast_conversation(conversation_id, [user_id])
        async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)

    async def async_mark_unread(self, user_id: str, conversation_id: str) -> None:
        """Flag a conversation as unread for the user until they open it.

        The read pointer is left alone, so other members' read receipts do not
        change.
        """
        await self._conversation_for(user_id, conversation_id)
        await self._run(self.store.set_marked_unread, conversation_id, user_id, True)
        self._broadcast_conversation(conversation_id, [user_id])
        async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)

    async def async_clear_history(self, user_id: str, conversation_id: str) -> None:
        """Hide the messages so far from the user only; others keep them."""
        await self._conversation_for(user_id, conversation_id)
        await self._run(self.store.clear_history_for, conversation_id, user_id)
        self._send_to_user(user_id, {"type": "history_cleared", "conversation_id": conversation_id})
        self._broadcast_conversation(conversation_id, [user_id])
        async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)

    async def async_clear_for_everyone(self, user_id: str, conversation_id: str) -> list[str]:
        """Delete every message of a conversation for everyone; admin only.

        The conversation and its members stay. Returns attachment ids for
        file cleanup.
        """
        conversation = await self._conversation_for(user_id, conversation_id)
        if not self.participants[user_id].is_admin:
            raise Forbidden("only an administrator can clear a chat for everyone")
        if conversation.kind == KIND_SYSTEM:
            raise Forbidden("this conversation is read-only")
        attachment_ids = await self._run(self.store.clear_conversation, conversation_id)
        if attachment_ids and self.media is not None:
            await self._run(self.media.delete, attachment_ids)
        members = conversation.active_member_ids()
        self._broadcast_to(members, {"type": "history_cleared", "conversation_id": conversation_id})
        self._broadcast_conversation(conversation_id, members)
        async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)
        return attachment_ids

    @staticmethod
    def _clean_group_name(name: str) -> str:
        name = " ".join(name.split())
        if not name:
            raise InvalidInput("group name is required")
        return name[:MAX_GROUP_NAME_LENGTH]

    # -- messages ----------------------------------------------------------

    def may_send_urgent(self, user_id: str) -> bool:
        """Return True if the user may send messages that break through mute."""
        if user_id == SYSTEM_SENDER_ID:
            return True
        if self.urgent_senders:
            return user_id in self.urgent_senders
        participant = self.participants.get(user_id)
        return participant is not None and participant.is_admin

    def _check_delivery(self, user_id: str, conversation_id: str, delivery: str) -> dict[str, Any] | None:
        """Validate the delivery mode and return the extra data that records it."""
        if delivery == DELIVERY_NORMAL:
            return None
        if delivery not in DELIVERIES:
            raise InvalidInput("unknown delivery")
        if delivery == DELIVERY_URGENT:
            if not self.may_send_urgent(user_id):
                raise Forbidden("you may not send urgent messages")
            last = self._last_urgent.get((user_id, conversation_id), -1e9)
            wait = last + URGENT_COOLDOWN_SECONDS - time.monotonic()
            if wait > 0 and user_id != SYSTEM_SENDER_ID:
                raise RateLimited("wait before sending another urgent message", int(wait) + 1)
        return {"delivery": delivery}

    async def _post_with_delivery(
        self,
        conversation: Conversation,
        sender_id: str,
        text: str,
        reply_to: int | None,
        attachment_ids: list[str],
        delivery: str,
        extra: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Post a message and start the urgent cooldown once it is stored."""
        if delivery_extra := self._check_delivery(sender_id, conversation.id, delivery):
            extra = {**(extra or {}), **delivery_extra}
        message = await self._post(conversation, sender_id, text, reply_to, attachment_ids, extra=extra)
        if delivery == DELIVERY_URGENT:
            self._last_urgent[(sender_id, conversation.id)] = time.monotonic()
        return message

    async def async_send_message(
        self,
        user_id: str,
        conversation_id: str,
        text: str,
        reply_to: int | None = None,
        attachment_ids: list[str] | None = None,
        delivery: str = DELIVERY_NORMAL,
    ) -> dict[str, Any]:
        """Store and distribute a message from a participant."""
        conversation = await self._conversation_for(user_id, conversation_id)
        if conversation.kind in (KIND_SYSTEM, KIND_BOT):
            raise Forbidden("this conversation is read-only")
        return await self._post_with_delivery(
            conversation,
            user_id,
            text,
            reply_to,
            attachment_ids or [],
            delivery,
            extra=self._with_location(user_id),
        )

    async def async_send_system_message(
        self,
        conversation_id: str,
        text: str,
        attachment_ids: list[str] | None = None,
        delivery: str = DELIVERY_NORMAL,
    ) -> dict[str, Any]:
        """Store and distribute a message from the virtual system sender."""
        conversation = await self._run(self.store.get_conversation, conversation_id)
        if conversation is None:
            raise NotFound()
        return await self._post_with_delivery(
            conversation, SYSTEM_SENDER_ID, text, None, attachment_ids or [], delivery
        )

    async def async_system_conversation(self, user_id: str) -> str:
        """Return the id of the user's private conversation with the system sender."""
        return await self._virtual_conversation(user_id, SYSTEM_SENDER_ID, KIND_SYSTEM)

    async def async_bot_conversation(self, user_id: str) -> str:
        """Return the id of the user's private conversation with the computer (games)."""
        conversation_id = await self._virtual_conversation(user_id, BOT_USER_ID, KIND_BOT)
        conversation = await self._run(self.store.get_conversation, conversation_id)
        member = conversation.member(user_id) if conversation is not None else None
        if member is not None and member.hidden:
            await self._run(self.store.set_hidden, conversation_id, user_id, False)
            self._broadcast_conversation(conversation_id, [user_id])
        return conversation_id

    async def _virtual_conversation(self, user_id: str, other_id: str, kind: str) -> str:
        """Return a user's conversation with a virtual sender, creating it if needed."""
        if not self.is_participant(user_id):
            raise InvalidInput("unknown recipient")
        key = direct_key(other_id, user_id)
        conversation = await self._run(self.store.find_direct, key)
        if conversation is None:
            conversation = await self._run(
                lambda: self.store.create_conversation(uuid.uuid4().hex, kind, None, None, [user_id], key)
            )
            self._broadcast_conversation(conversation.id, [user_id])
        return conversation.id

    async def _post(
        self,
        conversation: Conversation,
        sender_id: str,
        text: str,
        reply_to: int | None,
        attachment_ids: list[str],
        extra: dict[str, Any] | None = None,
        *,
        allow_empty: bool = False,
    ) -> dict[str, Any]:
        text = (text or "").strip()
        if len(text) > MAX_TEXT_LENGTH:
            raise InvalidInput("message is too long")
        if len(attachment_ids) > MAX_ATTACHMENTS_PER_MESSAGE:
            raise InvalidInput("too many attachments")
        if not text and not attachment_ids and not allow_empty:
            raise InvalidInput("message is empty")
        for attachment_id in attachment_ids:
            attachment = await self._run(self.store.get_attachment, attachment_id)
            if (
                attachment is None
                or attachment["message_id"] is not None
                or attachment["conversation_id"] != conversation.id
                or (sender_id != SYSTEM_SENDER_ID and attachment["uploader_id"] != sender_id)
            ):
                raise InvalidInput("invalid attachment")
        if reply_to is not None:
            original = await self._run(self.store.get_message, reply_to)
            if original is None or original["conversation_id"] != conversation.id:
                raise InvalidInput("invalid reply target")

        message_id = await self._run(
            lambda: self.store.add_message(conversation.id, sender_id, text, reply_to, attachment_ids, extra)
        )
        message = await self._run(self.store.get_message, message_id)
        assert message is not None
        self._clear_typing(conversation.id, sender_id)
        self._broadcast_to(
            conversation.active_member_ids(),
            {"type": "message", "conversation_id": conversation.id, "message": message},
        )
        self.hass.bus.async_fire(
            EVENT_MESSAGE_RECEIVED,
            {
                "conversation_id": conversation.id,
                "conversation_kind": conversation.kind,
                "conversation_name": conversation.name,
                "message_id": message_id,
                "sender_id": sender_id,
                "sender_name": self.display_name(sender_id),
                "text": text,
                "attachments": len(attachment_ids),
                "recipients": [m for m in conversation.active_member_ids() if m != sender_id],
            },
        )
        async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)
        for listener in self.message_listeners:
            try:
                result = listener(conversation, message)
                if hasattr(result, "__await__"):
                    await result
            except Exception:  # A broken listener must not lose the message.
                _LOGGER.exception("Message listener failed")
        return message

    # -- greetings ---------------------------------------------------------

    async def async_post_greeting(self, greeting: dict[str, Any], since: float) -> dict[str, Any] | None:
        """Post a greeting card on the family wall, unless it is there since ``since``.

        The text is empty like that of nudges, so automations that read wall
        posts aloud stay quiet at midnight; the phones get a silent notification.
        """
        previous = await self._run(self.store.latest_greeting, WALL_CONVERSATION_ID, since)
        if previous is not None and previous["extra"]["greeting"]["id"] == greeting["id"]:
            return None
        wall = await self._run(self.store.get_conversation, WALL_CONVERSATION_ID)
        if wall is None:
            return None
        extra = {"greeting": greeting, "delivery": DELIVERY_SILENT}
        return await self._post(wall, SYSTEM_SENDER_ID, "", None, [], extra=extra, allow_empty=True)

    async def async_unseen_greeting(self, user_id: str) -> dict[str, Any] | None:
        """Return the recent greeting whose animation the user has not seen yet."""
        wall = await self._conversation_for(user_id, WALL_CONVERSATION_ID)
        member = wall.member(user_id)
        assert member is not None
        since = max(member.visible_from, time.time() - GREETING_TTL_SECONDS)
        message = await self._run(self.store.latest_greeting, WALL_CONVERSATION_ID, since)
        if message is None:
            return None
        prefs = await self._run(self.store.get_prefs, user_id)
        return message if message["id"] > int(prefs.get("greeting_seen") or 0) else None

    # -- nudges --------------------------------------------------------------

    async def async_nudge(self, user_id: str, conversation_id: str, target_id: str) -> dict[str, Any]:
        """Ask one member of a conversation for attention with a vibration."""
        conversation = await self._conversation_for(user_id, conversation_id)
        if conversation.kind in (KIND_SYSTEM, KIND_BOT):
            raise Forbidden("this conversation is read-only")
        return await self._nudge(conversation, user_id, target_id)

    async def async_system_nudge(self, target_id: str) -> dict[str, Any]:
        """Nudge a participant from an automation, in their system conversation."""
        conversation_id = await self.async_system_conversation(target_id)
        conversation = await self._run(self.store.get_conversation, conversation_id)
        assert conversation is not None
        return await self._nudge(conversation, SYSTEM_SENDER_ID, target_id)

    async def _nudge(self, conversation: Conversation, sender_id: str, target_id: str) -> dict[str, Any]:
        target = conversation.member(target_id)
        if (
            target_id == sender_id
            or target is None
            or not target.active
            or not self.is_participant(target_id)
        ):
            raise InvalidInput("invalid nudge recipient")
        key = (sender_id, target_id)
        if sender_id != SYSTEM_SENDER_ID:
            wait = self._last_nudge.get(key, -1e9) + NUDGE_COOLDOWN_SECONDS - time.monotonic()
            if wait > 0:
                raise RateLimited("wait before nudging again", int(wait) + 1)
        extra = {"nudge": {"to": target_id}}
        if sender_id != SYSTEM_SENDER_ID:
            extra = self._with_location(sender_id, extra) or extra
        message = await self._post(conversation, sender_id, "", None, [], extra=extra, allow_empty=True)
        self._last_nudge[key] = time.monotonic()
        return message

    async def async_nudge_ack(
        self, user_id: str, conversation_id: str, message_id: int
    ) -> dict[str, Any] | None:
        """Answer a nudge with "here I am". Returns None if it was answered already."""
        self._require_participant(user_id)
        conversation = await self._run(self.store.get_conversation, conversation_id)
        member = conversation.member(user_id) if conversation is not None else None
        if conversation is None or member is None or not member.active:
            raise NotFound()
        message = await self._run(self.store.get_message, message_id)
        nudge = ((message or {}).get("extra") or {}).get("nudge")
        if (
            message is None
            or message["conversation_id"] != conversation_id
            or message["deleted"]
            or not nudge
            or nudge.get("to") != user_id
        ):
            raise NotFound("message")
        await self.async_mark_read(user_id, conversation_id)
        if message_id in self._acked_nudges or await self._run(
            self.store.has_nudge_ack, conversation_id, message_id
        ):
            self._acked_nudges.add(message_id)
            return None
        self._acked_nudges.add(message_id)
        ack = await self._post(
            conversation,
            user_id,
            "",
            None,
            [],
            extra={"nudge_ack": {"of": message_id, "to": message["sender_id"]}, "delivery": "silent"},
            allow_empty=True,
        )
        # Your own "here I am" is read by definition.
        await self.async_mark_read(user_id, conversation_id, ack["id"])
        return ack

    async def _own_message(self, user_id: str, conversation_id: str, message_id: int) -> dict[str, Any]:
        """Return a visible, not deleted message sent by the user."""
        await self._conversation_for(user_id, conversation_id)
        message = await self._run(self.store.get_message, message_id)
        if message is None or message["conversation_id"] != conversation_id or message["deleted"]:
            raise NotFound("message")
        if message["sender_id"] != user_id:
            raise Forbidden("only the sender can change a message")
        return message

    async def async_edit_message(
        self, user_id: str, conversation_id: str, message_id: int, text: str
    ) -> dict[str, Any]:
        """Change the text of an own message within the edit window."""
        message = await self._own_message(user_id, conversation_id, message_id)
        extra = message.get("extra") or {}
        if extra.get("game"):
            raise Forbidden("a game cannot be edited")
        if extra.get("nudge") or extra.get("nudge_ack"):
            raise Forbidden("a nudge cannot be edited")
        if extra.get("poll"):
            raise Forbidden("a poll cannot be edited")
        if time.time() - message["created_at"] > EDIT_WINDOW_SECONDS:
            raise Forbidden("the message can no longer be edited")
        text = (text or "").strip()
        if len(text) > MAX_TEXT_LENGTH:
            raise InvalidInput("message is too long")
        if not text and not message["attachments"]:
            raise InvalidInput("message is empty")
        if text == message["text"]:
            return message
        await self._run(self.store.edit_message, message_id, text)
        return await self._publish_update(conversation_id, message_id)

    async def async_delete_message(
        self, user_id: str, conversation_id: str, message_id: int
    ) -> dict[str, Any]:
        """Delete an own message for everyone."""
        await self._own_message(user_id, conversation_id, message_id)
        attachment_ids = await self._run(self.store.delete_message, message_id)
        if attachment_ids and self.media is not None:
            await self._run(self.media.delete, attachment_ids)
        updated = await self._publish_update(conversation_id, message_id)
        async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)
        return updated

    async def _publish_update(self, conversation_id: str, message_id: int) -> dict[str, Any]:
        message = await self._run(self.store.get_message, message_id)
        assert message is not None
        conversation = await self._run(self.store.get_conversation, conversation_id)
        if conversation is not None:
            self._broadcast_to(
                conversation.active_member_ids(),
                {"type": "message_updated", "conversation_id": conversation_id, "message": message},
            )
        return message

    async def async_forward_message(
        self, user_id: str, conversation_id: str, message_id: int, target_id: str
    ) -> dict[str, Any]:
        """Send a copy of a visible message (with its attachments) to another conversation."""
        source_conversation = await self._conversation_for(user_id, conversation_id)
        target = await self._conversation_for(user_id, target_id)
        if target.kind in (KIND_SYSTEM, KIND_BOT):
            raise Forbidden("this conversation is read-only")
        message = await self._run(self.store.get_message, message_id)
        member = source_conversation.member(user_id)
        assert member is not None
        if (
            message is None
            or message["conversation_id"] != conversation_id
            or message["deleted"]
            or message["created_at"] < member.visible_from
        ):
            raise NotFound("message")
        if any(
            key in (message.get("extra") or {}) for key in ("game", "nudge", "nudge_ack", "greeting", "poll")
        ):
            raise Forbidden("this message cannot be forwarded")
        copies: list[str] = []
        for attachment in message["attachments"]:
            new_id = new_attachment_id()
            if self.media is not None:
                await self._run(self.media.copy, attachment["id"], new_id)
            await self._run(self.store.copy_attachment, attachment["id"], new_id, target_id, user_id)
            copies.append(new_id)
        return await self._post(
            target,
            user_id,
            message["text"],
            None,
            copies,
            extra=self._with_location(user_id, {"forwarded": True}),
        )

    async def async_react(
        self, user_id: str, conversation_id: str, message_id: int, emoji: str | None
    ) -> None:
        """Set or clear the user's reaction to a message."""
        conversation = await self._conversation_for(user_id, conversation_id)
        message = await self._run(self.store.get_message, message_id)
        if message is None or message["conversation_id"] != conversation_id or message["deleted"]:
            raise NotFound("message")
        member = conversation.member(user_id)
        assert member is not None
        if message["created_at"] < member.visible_from:
            raise NotFound("message")
        if emoji is not None:
            emoji = emoji.strip()
            if not emoji or len(emoji) > MAX_REACTION_LENGTH:
                raise InvalidInput("invalid reaction")
        await self._run(self.store.set_reaction, message_id, user_id, emoji or None)
        self._broadcast_to(
            conversation.active_member_ids(),
            {
                "type": "reaction",
                "conversation_id": conversation_id,
                "message_id": message_id,
                "user_id": user_id,
                "emoji": emoji or None,
            },
        )
        self.hass.bus.async_fire(
            EVENT_REACTION,
            {
                "conversation_id": conversation_id,
                "message_id": message_id,
                "user_id": user_id,
                "emoji": emoji or None,
            },
        )

    async def async_mark_read(self, user_id: str, conversation_id: str, message_id: int | None = None) -> int:
        """Mark messages as read up to message_id (default: the newest)."""
        conversation = await self._conversation_for(user_id, conversation_id)
        if message_id is None:
            message_id = await self._run(self.store.latest_message_id, conversation_id)
        member = conversation.member(user_id)
        assert member is not None
        if message_id <= member.last_read_id:
            if member.marked_unread:
                await self._run(self.store.set_marked_unread, conversation_id, user_id, False)
                self._broadcast_conversation(conversation_id, [user_id])
                async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)
            return member.last_read_id
        last_read = await self._run(self.store.mark_read, conversation_id, user_id, message_id)
        if member.marked_unread:
            self._broadcast_conversation(conversation_id, [user_id])
        self._broadcast_to(
            conversation.active_member_ids(),
            {
                "type": "read",
                "conversation_id": conversation_id,
                "user_id": user_id,
                "last_read_id": last_read,
            },
        )
        self.hass.bus.async_fire(
            EVENT_READ,
            {"conversation_id": conversation_id, "user_id": user_id, "last_read_id": last_read},
        )
        async_dispatcher_send(self.hass, SIGNAL_UNREAD_CHANGED)
        for listener in self.read_listeners:
            listener(conversation_id, user_id)
        return last_read

    async def async_typing(self, user_id: str, conversation_id: str) -> None:
        """Broadcast a typing indicator to the other members."""
        conversation = await self._conversation_for(user_id, conversation_id)
        self._rt.typing[(conversation_id, user_id)] = time.monotonic() + TYPING_TTL
        self._broadcast_to(
            [m for m in conversation.active_member_ids() if m != user_id],
            {"type": "typing", "conversation_id": conversation_id, "user_id": user_id},
        )

    def _clear_typing(self, conversation_id: str, user_id: str) -> None:
        self._rt.typing.pop((conversation_id, user_id), None)

    # -- attachments -------------------------------------------------------

    async def async_check_upload(self, user_id: str, conversation_id: str) -> None:
        """Raise unless the user may upload into the conversation."""
        await self._conversation_for(user_id, conversation_id)

    async def async_add_image(
        self,
        conversation_id: str,
        uploader_id: str,
        content: bytes,
        mime: str,
        filename: str,
        width: int | None = None,
        height: int | None = None,
    ) -> str:
        """Store an image created on the server (automation) as an unsent attachment."""
        if self.media is None:
            raise InvalidInput("media storage is not available")
        attachment_id = new_attachment_id()
        await self._run(self.media.write, attachment_id, content)
        await self._run(
            lambda: self.store.add_attachment(
                attachment_id, conversation_id, uploader_id, mime, len(content), filename, width, height
            )
        )
        return attachment_id

    async def async_attachment_for(self, user_id: str, attachment_id: str) -> dict[str, Any]:
        """Return attachment metadata if the user may see it."""
        attachment = await self._run(self.store.get_attachment, attachment_id)
        if attachment is None:
            raise NotFound("attachment")
        conversation = await self._conversation_for(user_id, attachment["conversation_id"])
        if attachment["message_id"] is None:
            # Not sent yet: only the uploader may see it.
            if attachment["uploader_id"] != user_id:
                raise NotFound("attachment")
            return attachment
        member = conversation.member(user_id)
        assert member is not None
        message = await self._run(self.store.get_message, attachment["message_id"])
        if message is None or message["deleted"] or message["created_at"] < member.visible_from:
            raise NotFound("attachment")
        return attachment

    # -- preferences -------------------------------------------------------

    async def async_update_prefs(self, user_id: str, changes: dict[str, Any]) -> dict[str, Any]:
        """Store user preferences (theme, language, quick messages, sharing)."""
        self._require_participant(user_id)
        theme = changes.get("theme") or ""
        if theme.startswith(CUSTOM_THEME_PREFIX):
            theme_id = theme.removeprefix(CUSTOM_THEME_PREFIX)
            if all(t["id"] != theme_id for t in await self.async_themes_for(user_id)):
                raise NotFound("theme")
        prefs = await self._run(self.store.update_prefs, user_id, changes)
        if "share_location" in changes:
            if changes["share_location"] is None:
                self._share_overrides.pop(user_id, None)
            else:
                self._share_overrides[user_id] = bool(changes["share_location"])
            await self.async_refresh_participants()
        return prefs

    async def async_language_for(self, user_id: str) -> str | None:
        """Return the last language a user's client reported."""
        for sub in self._rt.subscribers.values():
            if sub.user_id == user_id and sub.language:
                return sub.language
        prefs = await self._run(self.store.get_prefs, user_id)
        return prefs.get("language")

    # -- themes ------------------------------------------------------------

    async def async_themes_for(self, user_id: str) -> list[dict[str, Any]]:
        """Return the user's own themes and those shared by the others."""
        themes = await self._run(self.store.list_themes)
        return [t for t in themes if t["shared"] or t["owner_id"] == user_id]

    async def _publish_themes(self) -> None:
        """Send everyone the themes they may use now."""
        themes = await self._run(self.store.list_themes)
        for user_id in self.online_users():
            visible = [t for t in themes if t["shared"] or t["owner_id"] == user_id]
            self._send_to_user(user_id, {"type": "themes", "themes": visible})

    async def _own_theme(self, user_id: str, theme_id: str) -> dict[str, Any]:
        """Return a theme the user made; others' themes can only be used."""
        self._require_participant(user_id)
        theme = await self._run(self.store.get_theme, theme_id)
        if theme is None or theme["owner_id"] != user_id:
            raise NotFound("theme")
        return theme

    async def async_save_theme(
        self, user_id: str, theme_id: str | None, name: str, shared: bool, style: dict[str, Any]
    ) -> dict[str, Any]:
        """Create a theme (no id) or change one of the user's own."""
        self._require_participant(user_id)
        if theme_id is None:
            themes = await self._run(self.store.list_themes)
            if sum(t["owner_id"] == user_id for t in themes) >= MAX_THEMES_PER_USER:
                raise ChatError("too_many_themes", "too many themes")
            theme_id = uuid.uuid4().hex
        else:
            await self._own_theme(user_id, theme_id)
        theme = {"id": theme_id, "owner_id": user_id, "name": name, "shared": shared, "style": style}
        await self._run(self.store.save_theme, theme)
        await self._publish_themes()
        return theme

    async def async_delete_theme(self, user_id: str, theme_id: str) -> None:
        """Delete one of the user's own themes; its users fall back to Classic."""
        await self._own_theme(user_id, theme_id)
        await self._run(self.store.delete_theme, theme_id)
        await self._publish_themes()

    # -- sharing from other apps -------------------------------------------

    def _expire_shares(self) -> None:
        cutoff = time.time() - SHARE_TTL_SECONDS
        for share_id in [k for k, v in self._shares.items() if v["created_at"] < cutoff]:
            del self._shares[share_id]

    def pending_shares(self, user_id: str) -> list[dict[str, Any]]:
        """Return the user's shared content that has not been sent yet, oldest first."""
        self._expire_shares()
        return sorted(
            (dict(s) for s in self._shares.values() if s["user_id"] == user_id),
            key=lambda s: s["created_at"],
        )

    @callback
    def async_add_share(self, user_id: str, text: str, source: str | None = None) -> dict[str, Any] | None:
        """Keep shared text until the user picks a conversation; None if not allowed."""
        text = text.strip()[:MAX_TEXT_LENGTH]
        if not text or not self.is_participant(user_id):
            return None
        mine = self.pending_shares(user_id)
        for old in mine[: max(0, len(mine) - MAX_PENDING_SHARES + 1)]:
            del self._shares[old["id"]]
        share = {
            "id": uuid.uuid4().hex,
            "user_id": user_id,
            "text": text,
            "source": source,
            "created_at": time.time(),
        }
        self._shares[share["id"]] = share
        self._send_to_user(user_id, {"type": "share", "share": dict(share)})
        return dict(share)

    def _close_share(self, user_id: str, share_id: str) -> None:
        self._shares.pop(share_id, None)
        self._send_to_user(user_id, {"type": "share_closed", "share_id": share_id})
        for listener in self.share_closed_listeners:
            try:
                listener(user_id, share_id)
            except Exception:  # A broken listener must not block the chat.
                _LOGGER.exception("Share listener failed")

    def _own_share(self, user_id: str, share_id: str) -> dict[str, Any]:
        self._expire_shares()
        share = self._shares.get(share_id)
        if share is None or share["user_id"] != user_id:
            raise NotFound("share")
        return share

    async def async_send_share(
        self, user_id: str, share_id: str, conversation_id: str, text: str | None = None
    ) -> dict[str, Any]:
        """Send shared content (optionally edited) to a conversation."""
        share = self._own_share(user_id, share_id)
        message = await self.async_send_message(
            user_id, conversation_id, share["text"] if text is None else text
        )
        self._close_share(user_id, share_id)
        return message

    @callback
    def async_dismiss_share(self, user_id: str, share_id: str) -> None:
        """Drop shared content without sending it."""
        self._own_share(user_id, share_id)
        self._close_share(user_id, share_id)

    # -- live updates ------------------------------------------------------

    @callback
    def async_subscribe(
        self, user_id: str, send: Callable[[dict[str, Any]], None], language: str | None
    ) -> int:
        """Register a client; return a subscription id."""
        self._require_participant(user_id)
        was_online = user_id in self.online_users()
        sub_id = self._rt.next_subscriber_id
        self._rt.next_subscriber_id += 1
        self._rt.subscribers[sub_id] = Subscriber(user_id, send, language=language)
        if not was_online:
            self._broadcast_all({"type": "presence", "user_id": user_id, "online": True})
        return sub_id

    @callback
    def async_unsubscribe(self, sub_id: int) -> None:
        """Remove a client."""
        sub = self._rt.subscribers.pop(sub_id, None)
        if sub and sub.user_id not in self.online_users():
            self._broadcast_all({"type": "presence", "user_id": sub.user_id, "online": False})

    @callback
    def async_set_viewing(self, sub_id: int, conversation_id: str | None) -> None:
        """Record which conversation a client has open and visible."""
        sub = self._rt.subscribers.get(sub_id)
        if sub is not None:
            sub.viewing = conversation_id

    def is_viewing(self, user_id: str, conversation_id: str) -> bool:
        """Return True if the user has the conversation open on any client."""
        return any(
            sub.user_id == user_id and sub.viewing == conversation_id for sub in self._rt.subscribers.values()
        )

    def online_users(self) -> list[str]:
        """Return users with at least one connected client."""
        return sorted({sub.user_id for sub in self._rt.subscribers.values()})

    def _send_to_user(self, user_id: str, payload: dict[str, Any]) -> None:
        self._broadcast_to([user_id], payload)

    def _broadcast_to(self, user_ids: list[str], payload: dict[str, Any]) -> None:
        targets = set(user_ids)
        for sub in list(self._rt.subscribers.values()):
            if sub.user_id in targets:
                self._safe_send(sub, payload)

    def _broadcast_all(self, payload: dict[str, Any]) -> None:
        for sub in list(self._rt.subscribers.values()):
            self._safe_send(sub, payload)

    @staticmethod
    def _safe_send(sub: Subscriber, payload: dict[str, Any]) -> None:
        try:
            sub.send(payload)
        except Exception:  # A dead connection must not break the others.
            _LOGGER.debug("Failed to deliver update to a client", exc_info=True)

    def _broadcast_conversation(self, conversation_id: str, user_ids: list[str]) -> None:
        """Tell clients that a conversation changed; they refetch it."""
        self._broadcast_to(user_ids, {"type": "conversation_changed", "conversation_id": conversation_id})

    # -- maintenance -------------------------------------------------------

    async def async_purge(self, retention_days: int) -> list[str]:
        """Delete messages older than the retention period."""
        now = time.time()
        older_than = now - retention_days * 86400 if retention_days > 0 else 0.0
        # Uploads that were never sent are dropped after a day.
        return await self._run(self.store.purge, older_than, now - 86400)
