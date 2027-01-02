"""Polls: a chat card where everyone grades or picks options.

A poll lives in its message: the title is the message text, the rest is
``extra["poll"]``::

    {
        "mode": "food" | "rate" | "single" | "multi",
        "options": [{"id": 1, "text": "Lasagne", "by": user id}],
        "votes": {user id: {"1": "good" | "ok" | "no" | "yes"}},
        "next_id": 2,
        "created_by": user id,
        "closes_at": deadline or None,
        "remind_at": when to remind by itself, or None (also once done),
        "closed_at": timestamp or None,
    }

Votes are not secret: everyone in the conversation sees who chose what.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import time
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.start import async_at_started
import voluptuous as vol

from .const import (
    KIND_BOT,
    KIND_SYSTEM,
    MAX_POLL_DURATION_SECONDS,
    MAX_POLL_OPTION_LENGTH,
    MAX_POLL_OPTIONS,
    MAX_POLL_RESULT_OPTIONS,
    MAX_POLL_TITLE_LENGTH,
    POLL_AUTO_REMIND_MAX_SECONDS,
    POLL_AUTO_REMIND_MIN_SECONDS,
    POLL_MODES,
    POLL_MODES_RATED,
    POLL_PICK,
    POLL_RATINGS,
    POLL_REMIND_COOLDOWN_SECONDS,
    SYSTEM_SENDER_ID,
)
from .manager import ChatError, ChatManager, Forbidden, InvalidInput, NotFound, RateLimited
from .models import FamilyChatData
from .notify import Notifier
from .store import Conversation
from .text import clean_item, normalize
from .websocket_api import _chat_command


def has_voted(poll: dict[str, Any], user_id: str) -> bool:
    """Whether someone is done: graded every option, or picked at least one."""
    votes = poll["votes"].get(user_id, {})
    if poll["mode"] in POLL_MODES_RATED:
        return all(str(option["id"]) in votes for option in poll["options"])
    return bool(votes)


def winners(poll: dict[str, Any]) -> list[str]:
    """Return the options to name as the result, best first.

    Graded polls: what somebody wants and nobody refused, by the most "good"
    then "ok" votes (as the panel ranks them). Otherwise: by the most picks.
    """

    def count(option: dict[str, Any], vote: str) -> int:
        return sum(votes.get(str(option["id"])) == vote for votes in poll["votes"].values())

    if poll["mode"] in POLL_MODES_RATED:
        fitting = [o for o in poll["options"] if count(o, "good") and not count(o, "no")]
        fitting.sort(key=lambda o: (-count(o, "good"), -count(o, "ok")))
        return [o["text"] for o in fitting[:MAX_POLL_RESULT_OPTIONS]]
    picked = [o for o in poll["options"] if count(o, POLL_PICK)]
    picked.sort(key=lambda o: -count(o, POLL_PICK))
    return [f"{o['text']} ({count(o, POLL_PICK)})" for o in picked[:MAX_POLL_RESULT_OPTIONS]]


class PollService:
    """Creates and changes polls."""

    def __init__(self, manager: ChatManager, notifier: Notifier) -> None:
        """Initialise the service."""
        self.manager = manager
        self.notifier = notifier
        # Changes read, modify and write the whole poll, so one at a time.
        self._lock = asyncio.Lock()
        # message id -> time of the last reminder
        self._reminded: dict[int, float] = {}
        self._unsub_timer: CALLBACK_TYPE | None = None
        self._unsub_started: CALLBACK_TYPE | None = None
        self._stopped = False

    # -- deadlines ----------------------------------------------------------

    @callback
    def async_start(self) -> None:
        """Follow deadlines once Home Assistant runs, so that overdue polls can notify."""

        async def started(_hass: HomeAssistant) -> None:
            await self._async_run_due()

        self._unsub_started = async_at_started(self.manager.hass, started)

    @callback
    def async_stop(self) -> None:
        """Stop following deadlines."""
        self._stopped = True
        for unsub in (self._unsub_timer, self._unsub_started):
            if unsub is not None:
                unsub()
        self._unsub_timer = self._unsub_started = None

    async def _async_run_due(self, _now: Any = None) -> None:
        """Close and remind what is due, then set a timer for the next deadline."""
        now = time.time()
        upcoming: list[float] = []
        for message in await self._open_polls():
            poll = message["extra"]["poll"]
            due = [at for at in (poll["remind_at"], poll["closes_at"]) if at is not None]
            if due and min(due) <= now:
                try:
                    await self._async_due(message["conversation_id"], message["id"], now)
                except ChatError:
                    continue  # Deleted or closed in the meantime.
                due = [at for at in due if at > now] if poll["closes_at"] > now else []
            upcoming.extend(due)
        # Another run may have set a timer while this one was waiting.
        if self._unsub_timer is not None:
            self._unsub_timer()
            self._unsub_timer = None
        if upcoming and not self._stopped:
            delay = max(1.0, min(upcoming) - time.time())
            self._unsub_timer = async_call_later(self.manager.hass, delay, self._async_timer)

    async def _async_timer(self, now: Any) -> None:
        self._unsub_timer = None
        await self._async_run_due(now)

    async def _async_due(self, conversation_id: str, message_id: int, now: float) -> None:
        async with self._lock:
            message, poll = await self._message(conversation_id, message_id)
            if poll["closed_at"] is not None:
                return
            closing = poll["closes_at"] <= now
            if closing:
                poll["closed_at"] = now
            elif poll["remind_at"] is None or poll["remind_at"] > now:
                return
            poll["remind_at"] = None
            message = await self._store(message)
        hass = self.manager.hass
        conversation = await hass.async_add_executor_job(self.manager.store.get_conversation, conversation_id)
        if conversation is None:
            return
        if closing:
            await self._notify_result(conversation, message, SYSTEM_SENDER_ID)
            return
        for member_id in self._waiting(conversation, poll):
            await self.notifier.async_notify_poll(conversation, message, member_id, SYSTEM_SENDER_ID)

    async def _open_polls(self) -> list[dict[str, Any]]:
        return await self.manager.hass.async_add_executor_job(self.manager.store.open_polls)

    async def async_open_for(self, user_id: str, conversations: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Return the open polls a user can see in these conversations."""
        known = {conversation["id"] for conversation in conversations}
        store = self.manager.store
        result = []
        for message in await self._open_polls():
            if message["conversation_id"] not in known:
                continue
            conversation = await self.manager.hass.async_add_executor_job(
                store.get_conversation, message["conversation_id"]
            )
            member = conversation.member(user_id) if conversation is not None else None
            if member is not None and member.active and message["created_at"] >= member.visible_from:
                result.append(message)
        return result

    # -- notifications ------------------------------------------------------

    def _waiting(self, conversation: Conversation, poll: dict[str, Any]) -> list[str]:
        return [
            member_id
            for member_id in conversation.active_member_ids()
            if self.manager.is_participant(member_id) and not has_voted(poll, member_id)
        ]

    async def _notify_result(
        self, conversation: Conversation, message: dict[str, Any], closed_by: str
    ) -> None:
        """Tell the members the result, like a message: not when muted or looking at the chat."""
        result = winners(message["extra"]["poll"])
        for member in conversation.members.values():
            if (
                member.active
                and not member.muted
                and member.user_id != closed_by
                and not self.manager.is_viewing(member.user_id, conversation.id)
            ):
                await self.notifier.async_notify_poll(
                    conversation, message, member.user_id, closed_by, result
                )

    # -- changes ------------------------------------------------------------

    @staticmethod
    def _add_option(poll: dict[str, Any], user_id: str, text: str) -> bool:
        """Add an option; False if it is empty or already there."""
        text = clean_item(text, MAX_POLL_OPTION_LENGTH)
        key = normalize(text)
        if not key or any(normalize(option["text"]) == key for option in poll["options"]):
            return False
        if len(poll["options"]) >= MAX_POLL_OPTIONS:
            raise ChatError("too_many", "too many options")
        poll["options"].append({"id": poll["next_id"], "text": text, "by": user_id})
        poll["next_id"] += 1
        return True

    async def async_create(
        self,
        user_id: str,
        conversation_id: str,
        title: str,
        mode: str,
        options: list[str],
        closes_at: float | None = None,
    ) -> dict[str, Any]:
        """Post a new poll; with ``closes_at`` it closes by itself then."""
        conversation = await self.manager.async_conversation_for(user_id, conversation_id)
        if conversation.kind in (KIND_SYSTEM, KIND_BOT):
            raise Forbidden("this conversation is read-only")
        title = " ".join(title.split())
        if not title:
            raise InvalidInput("a poll needs a title")
        remind_at = None
        if closes_at is not None:
            length = closes_at - time.time()
            if not 0 < length <= MAX_POLL_DURATION_SECONDS:
                raise ChatError("bad_deadline", "the deadline must be in the next 90 days")
            if length >= 2 * POLL_AUTO_REMIND_MIN_SECONDS:
                lead = max(POLL_AUTO_REMIND_MIN_SECONDS, min(length / 4, POLL_AUTO_REMIND_MAX_SECONDS))
                remind_at = closes_at - lead
        poll: dict[str, Any] = {
            "mode": mode,
            "options": [],
            "votes": {},
            "next_id": 1,
            "created_by": user_id,
            "closes_at": closes_at,
            "remind_at": remind_at,
            "closed_at": None,
        }
        for text in options:
            self._add_option(poll, user_id, text)
        if len(poll["options"]) < (1 if mode in POLL_MODES_RATED else 2):
            raise InvalidInput("a poll needs more options")
        extra: dict[str, Any] = {"poll": poll}
        if location := self.manager.location_snapshot(user_id):
            extra["location"] = location
        message = await self.manager.async_post(conversation, user_id, title, extra)
        if closes_at is not None:
            await self._async_run_due()
        return message

    async def _message(self, conversation_id: str, message_id: int) -> tuple[dict[str, Any], dict[str, Any]]:
        """Return a poll's message and the poll in it."""
        message = await self.manager.hass.async_add_executor_job(self.manager.store.get_message, message_id)
        poll = ((message or {}).get("extra") or {}).get("poll")
        if message is None or poll is None or message["conversation_id"] != conversation_id:
            raise NotFound("poll")
        return message, poll

    async def _store(self, message: dict[str, Any]) -> dict[str, Any]:
        """Save a changed poll and show it to everyone."""
        await self.manager.hass.async_add_executor_job(
            self.manager.store.set_extra, message["id"], message["extra"]
        )
        return await self.manager.async_publish_update(message["conversation_id"], message["id"])

    async def _load(
        self, user_id: str, conversation_id: str, message_id: int
    ) -> tuple[Conversation, dict[str, Any], dict[str, Any]]:
        """Return the conversation, message and poll if the user can see them."""
        conversation = await self.manager.async_conversation_for(user_id, conversation_id)
        member = conversation.member(user_id)
        assert member is not None
        message, poll = await self._message(conversation_id, message_id)
        if message["created_at"] < member.visible_from:
            raise NotFound("poll")
        return conversation, message, poll

    async def _change(
        self,
        user_id: str,
        conversation_id: str,
        message_id: int,
        change: Callable[[dict[str, Any]], None],
        *,
        when_closed: bool = False,
    ) -> dict[str, Any]:
        """Apply a change to a poll, store it and show it to everyone."""
        async with self._lock:
            _, message, poll = await self._load(user_id, conversation_id, message_id)
            if poll["closed_at"] is not None and not when_closed:
                raise ChatError("closed", "the poll is closed")
            change(poll)
            return await self._store(message)

    def _may_manage(self, poll: dict[str, Any], user_id: str) -> bool:
        return poll["created_by"] == user_id or self.manager.participants[user_id].is_admin

    async def async_vote(
        self, user_id: str, conversation_id: str, message_id: int, option_id: int, value: str | None
    ) -> dict[str, Any]:
        """Grade or pick an option; None takes the vote back."""

        def change(poll: dict[str, Any]) -> None:
            if all(option["id"] != option_id for option in poll["options"]):
                raise NotFound("option")
            allowed = POLL_RATINGS if poll["mode"] in POLL_MODES_RATED else (POLL_PICK,)
            if value is not None and value not in allowed:
                raise InvalidInput("unknown vote")
            votes = poll["votes"].pop(user_id, {})
            if value is None:
                votes.pop(str(option_id), None)
            elif poll["mode"] == "single":
                votes = {str(option_id): value}
            else:
                votes[str(option_id)] = value
            if votes:
                poll["votes"][user_id] = votes

        return await self._change(user_id, conversation_id, message_id, change)

    async def async_add(
        self, user_id: str, conversation_id: str, message_id: int, text: str
    ) -> dict[str, Any]:
        """Add an option to an open poll; any member may do this."""

        def change(poll: dict[str, Any]) -> None:
            if not clean_item(text, MAX_POLL_OPTION_LENGTH):
                raise InvalidInput("empty option")
            if not self._add_option(poll, user_id, text):
                raise ChatError("exists", "already in the poll")

        return await self._change(user_id, conversation_id, message_id, change)

    async def async_remove(
        self, user_id: str, conversation_id: str, message_id: int, option_id: int
    ) -> dict[str, Any]:
        """Remove an option with its votes: who added it, the poll's creator or an administrator."""

        def change(poll: dict[str, Any]) -> None:
            option = next((o for o in poll["options"] if o["id"] == option_id), None)
            if option is None:
                raise NotFound("option")
            if option["by"] != user_id and not self._may_manage(poll, user_id):
                raise Forbidden("only who added an option can remove it")
            if len(poll["options"]) == 1:
                raise InvalidInput("the last option cannot be removed")
            poll["options"].remove(option)
            for voter in list(poll["votes"]):
                poll["votes"][voter].pop(str(option_id), None)
                if not poll["votes"][voter]:
                    del poll["votes"][voter]

        return await self._change(user_id, conversation_id, message_id, change)

    async def async_close(
        self, user_id: str, conversation_id: str, message_id: int, closed: bool
    ) -> dict[str, Any]:
        """Close or reopen a poll: its creator or an administrator."""

        def change(poll: dict[str, Any]) -> None:
            if not self._may_manage(poll, user_id):
                raise Forbidden("only the creator can close a poll")
            if closed == (poll["closed_at"] is not None):
                raise ChatError("unchanged", "nothing to change")
            if closed:
                poll["closed_at"] = time.time()
            else:
                # Reopened by hand, so it is closed by hand too.
                poll.update(closed_at=None, closes_at=None, remind_at=None)

        message = await self._change(user_id, conversation_id, message_id, change, when_closed=True)
        if closed:
            conversation = await self.manager.async_conversation_for(user_id, conversation_id)
            await self._notify_result(conversation, message, user_id)
        return message

    async def async_remind(self, user_id: str, conversation_id: str, message_id: int) -> list[str]:
        """Notify the members whose vote is missing; return their user ids.

        Like a nudge this is meant for one person's attention, so it also
        reaches members who muted the conversation.
        """
        conversation, message, poll = await self._load(user_id, conversation_id, message_id)
        if poll["closed_at"] is not None:
            raise ChatError("closed", "the poll is closed")
        waiting = [u for u in self._waiting(conversation, poll) if u != user_id]
        if not waiting:
            return []
        now = time.monotonic()
        previous = self._reminded.get(message_id)
        if previous is not None and (wait := previous + POLL_REMIND_COOLDOWN_SECONDS - now) > 0:
            raise RateLimited("wait before reminding again", int(wait) + 1)
        self._reminded[message_id] = now
        reached = [
            member_id
            for member_id in waiting
            if await self.notifier.async_notify_poll(conversation, message, member_id, user_id)
        ]
        if not reached:
            self._reminded.pop(message_id, None)
            raise ChatError("unavailable", "the notification script is not available")
        return reached


# -- WebSocket commands ---------------------------------------------------------

_POLL = {vol.Required("conversation_id"): str, vol.Required("message_id"): vol.Coerce(int)}
_OPTION = vol.All(str, vol.Length(max=MAX_POLL_OPTION_LENGTH))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/poll/create",
        vol.Required("conversation_id"): str,
        vol.Required("title"): vol.All(str, vol.Length(min=1, max=MAX_POLL_TITLE_LENGTH)),
        vol.Required("mode"): vol.In(POLL_MODES),
        vol.Required("options"): vol.All([_OPTION], vol.Length(min=1, max=MAX_POLL_OPTIONS)),
        # Seconds since the epoch.
        vol.Optional("closes_at"): vol.Any(None, vol.Coerce(float)),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_create(hass, connection, msg, data: FamilyChatData) -> None:
    """Post a poll."""
    message = await data.polls.async_create(
        connection.user.id,
        msg["conversation_id"],
        msg["title"],
        msg["mode"],
        msg["options"],
        msg.get("closes_at"),
    )
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/poll/vote",
        **_POLL,
        vol.Required("option_id"): vol.Coerce(int),
        vol.Required("value"): vol.Any(None, str),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_vote(hass, connection, msg, data: FamilyChatData) -> None:
    """Grade or pick an option."""
    message = await data.polls.async_vote(
        connection.user.id, msg["conversation_id"], msg["message_id"], msg["option_id"], msg["value"]
    )
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/poll/add", **_POLL, vol.Required("text"): _OPTION}
)
@websocket_api.async_response
@_chat_command
async def ws_add(hass, connection, msg, data: FamilyChatData) -> None:
    """Add an option."""
    message = await data.polls.async_add(
        connection.user.id, msg["conversation_id"], msg["message_id"], msg["text"]
    )
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "family_chat/poll/remove",
        **_POLL,
        vol.Required("option_id"): vol.Coerce(int),
    }
)
@websocket_api.async_response
@_chat_command
async def ws_remove(hass, connection, msg, data: FamilyChatData) -> None:
    """Remove an option."""
    message = await data.polls.async_remove(
        connection.user.id, msg["conversation_id"], msg["message_id"], msg["option_id"]
    )
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command(
    {vol.Required("type"): "family_chat/poll/close", **_POLL, vol.Required("closed"): bool}
)
@websocket_api.async_response
@_chat_command
async def ws_close(hass, connection, msg, data: FamilyChatData) -> None:
    """Close or reopen a poll."""
    message = await data.polls.async_close(
        connection.user.id, msg["conversation_id"], msg["message_id"], msg["closed"]
    )
    connection.send_result(msg["id"], message)


@websocket_api.websocket_command({vol.Required("type"): "family_chat/poll/remind", **_POLL})
@websocket_api.async_response
@_chat_command
async def ws_remind(hass, connection, msg, data: FamilyChatData) -> None:
    """Remind the members whose vote is missing."""
    user_ids = await data.polls.async_remind(connection.user.id, msg["conversation_id"], msg["message_id"])
    connection.send_result(msg["id"], {"user_ids": user_ids})


@callback
def async_register_poll_commands(hass: HomeAssistant) -> None:
    """Register the poll commands."""
    for command in (ws_create, ws_vote, ws_add, ws_remove, ws_close, ws_remind):
        websocket_api.async_register_command(hass, command)
