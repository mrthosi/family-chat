"""Home Assistant side of the games: storage, permissions and live updates.

A game is shown in the chat as one message (a "game card") whose
``extra["game"]`` holds a public summary. The full state lives in the
``games`` table, which is created the first time games are enabled. Each
player receives their own view of the state, so hidden information (the
opponent's ships, a secret choice) never leaves the server.
"""

from __future__ import annotations

import asyncio
import json
import logging
import random
import sqlite3
import time
from typing import TYPE_CHECKING, Any
import uuid

from ..const import KIND_SYSTEM
from ..manager import ChatError, Forbidden, InvalidInput, NotFound
from . import game_name
from .base import GameRules, GroupRules, IllegalMove

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

    from ..manager import ChatManager
    from ..notify import Notifier
    from ..store import Conversation

_LOGGER = logging.getLogger(__name__)

SCHEMA = """
CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    game_type TEXT NOT NULL,
    options TEXT NOT NULL,
    invited_by TEXT NOT NULL,
    players TEXT NOT NULL,
    status TEXT NOT NULL,
    state TEXT,
    draw_offer TEXT,
    created_at REAL NOT NULL,
    updated_at REAL NOT NULL,
    setup TEXT
);
CREATE INDEX IF NOT EXISTS games_conversation ON games(conversation_id, status);
"""


def _create_schema(db: sqlite3.Connection) -> None:
    db.executescript(SCHEMA)
    columns = {row[1] for row in db.execute("PRAGMA table_info(games)")}
    if "setup" not in columns:  # tables made by 0.6.x
        db.execute("ALTER TABLE games ADD COLUMN setup TEXT")


STATUS_INVITED = "invited"
STATUS_ACTIVE = "active"
STATUS_FINISHED = "finished"
STATUS_DECLINED = "declined"
STATUS_CANCELLED = "cancelled"
OPEN_STATUSES = (STATUS_INVITED, STATUS_ACTIVE)

# "Your turn" is announced at most this often per player and game.
TURN_NOTIFY_SECONDS = 600

STRINGS: dict[str, dict[str, str]] = {
    "en": {
        "your_turn": "🎲 {game}: your turn",
        "won": "🎲 {game}: you won! 🏆",
        "lost": "🎲 {game}: {name} won",
        "draw": "🎲 {game}: draw",
        "declined": "🎲 {game}: {name} declined",
        "started": "🎲 {game}: the game has started",
    },
    "hu": {
        "your_turn": "🎲 {game}: te jössz",
        "won": "🎲 {game}: nyertél! 🏆",
        "lost": "🎲 {game}: {name} nyert",
        "draw": "🎲 {game}: döntetlen",
        "declined": "🎲 {game}: {name} nem kért belőle",
        "started": "🎲 {game}: indul a játék",
    },
}


def strings_for(language: str | None) -> dict[str, str]:
    """Return game notification strings for a language."""
    base = (language or "en").split("-")[0].lower()
    return STRINGS.get(base, STRINGS["en"])


class GameError(ChatError):
    """A move or request was refused."""

    def __init__(self, message: str) -> None:
        """Create the error."""
        super().__init__("game_error", message)


class GameService:
    """Creates games and validates every move on the server."""

    def __init__(
        self, hass: HomeAssistant, manager: ChatManager, notifier: Notifier, rules: dict[str, GameRules]
    ) -> None:
        """Initialise the service."""
        self.hass = hass
        self.manager = manager
        self.notifier = notifier
        self.rules = rules
        self._locks: dict[str, asyncio.Lock] = {}
        self._last_turn_notice: dict[tuple[str, str], float] = {}
        self._rng = random.SystemRandom()

    async def async_setup(self) -> None:
        """Create the games table if needed."""
        await self.hass.async_add_executor_job(self.manager.store.run, _create_schema)

    def catalog(self) -> list[dict[str, Any]]:
        """Return the enabled games for the client."""
        return [
            {
                "id": rules.info.id,
                "min_players": rules.info.min_players,
                "max_players": rules.info.max_players,
                "kinds": list(rules.info.kinds),
                "options": {name: list(values) for name, values in rules.info.options.items()},
                "draw_offers": rules.info.draw_offers,
                "lobby": rules.info.lobby,
                "setup": rules.info.setup,
            }
            for rules in self.rules.values()
        ]

    # -- storage -----------------------------------------------------------

    async def _db(self, func: Any) -> Any:
        return await self.hass.async_add_executor_job(self.manager.store.run, func)

    @staticmethod
    def _row_to_game(row: sqlite3.Row | None) -> dict[str, Any] | None:
        if row is None:
            return None
        return {
            "id": row["id"],
            "conversation_id": row["conversation_id"],
            "message_id": row["message_id"],
            "type": row["game_type"],
            "options": json.loads(row["options"]),
            "invited_by": row["invited_by"],
            "players": json.loads(row["players"]),
            "status": row["status"],
            "state": json.loads(row["state"]) if row["state"] else None,
            "draw_offer": row["draw_offer"],
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
            "setup": json.loads(row["setup"]) if row["setup"] else {},
        }

    async def _load(self, game_id: str) -> dict[str, Any] | None:
        row = await self._db(lambda db: db.execute("SELECT * FROM games WHERE id = ?", (game_id,)).fetchone())
        return self._row_to_game(row)

    async def _save(self, game: dict[str, Any]) -> None:
        game["updated_at"] = time.time()
        values = (
            game["id"],
            game["conversation_id"],
            game["message_id"],
            game["type"],
            json.dumps(game["options"]),
            game["invited_by"],
            json.dumps(game["players"]),
            game["status"],
            json.dumps(game["state"]) if game["state"] is not None else None,
            game["draw_offer"],
            game["created_at"],
            game["updated_at"],
            json.dumps(game["setup"]) if game.get("setup") else None,
        )
        await self._db(
            lambda db: db.execute(
                "INSERT OR REPLACE INTO games (id, conversation_id, message_id, game_type, options, "
                "invited_by, players, status, state, draw_offer, created_at, updated_at, setup) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                values,
            )
        )

    # -- helpers -----------------------------------------------------------

    def _rules(self, game_type: str) -> GameRules:
        rules = self.rules.get(game_type)
        if rules is None:
            raise GameError("this game is not enabled")
        return rules

    def _lock(self, game_id: str) -> asyncio.Lock:
        return self._locks.setdefault(game_id, asyncio.Lock())

    async def _game_for(self, user_id: str, game_id: str) -> tuple[dict[str, Any], Conversation]:
        game = await self._load(game_id)
        if game is None:
            raise NotFound("game")
        conversation = await self.manager.async_conversation_for(user_id, game["conversation_id"])
        message = await self.hass.async_add_executor_job(self.manager.store.get_message, game["message_id"])
        if message is None or message["deleted"]:
            raise NotFound("game")
        return game, conversation

    def _seat(self, game: dict[str, Any], user_id: str) -> int | None:
        return game["players"].index(user_id) if user_id in game["players"] else None

    def summary(self, game: dict[str, Any]) -> dict[str, Any]:
        """Return the public part of a game, stored on its chat card."""
        result: dict[str, Any] = {
            "id": game["id"],
            "type": game["type"],
            "status": game["status"],
            "options": game["options"],
            "invited_by": game["invited_by"],
            "players": game["players"],
            "turn": [],
            "winner": None,
            "reason": None,
            "draw_offer": game["draw_offer"],
            "lobby": False,
        }
        rules = self.rules.get(game["type"])
        if rules is not None:
            result["lobby"] = rules.info.lobby
        if game["state"] is not None and rules is not None:
            result["turn"] = [game["players"][seat] for seat in rules.to_move(game["state"])]
            outcome = rules.outcome(game["state"])
            if outcome is not None:
                result["winner"] = None if outcome.winner is None else game["players"][outcome.winner]
                result["reason"] = outcome.reason
        return result

    def view_for(self, game: dict[str, Any], user_id: str) -> dict[str, Any]:
        """Return the game as one user may see it."""
        result = self.summary(game)
        result["conversation_id"] = game["conversation_id"]
        result["message_id"] = game["message_id"]
        result["seat"] = self._seat(game, user_id)
        rules = self.rules.get(game["type"])
        result["state"] = (
            rules.view(game["state"], result["seat"])
            if game["state"] is not None and rules is not None
            else None
        )
        return result

    async def _publish(self, game: dict[str, Any], conversation: Conversation) -> None:
        """Update the chat card and send each member their own view."""
        await self.hass.async_add_executor_job(
            self.manager.store.set_extra, game["message_id"], {"game": self.summary(game)}
        )
        await self.manager.async_publish_update(conversation.id, game["message_id"])
        for user_id in conversation.active_member_ids():
            self.manager.send_to_user(
                user_id,
                {"type": "game", "conversation_id": conversation.id, "game": self.view_for(game, user_id)},
            )

    # -- requests ----------------------------------------------------------

    async def async_create(
        self,
        user_id: str,
        conversation_id: str,
        game_type: str,
        options: dict[str, Any] | None,
        setup: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Invite the other members of a conversation to a game.

        A group game (``lobby``) is announced instead: members join, and the
        starter starts it.
        """
        rules = self._rules(game_type)
        conversation = await self.manager.async_conversation_for(user_id, conversation_id)
        if conversation.kind == KIND_SYSTEM or conversation.kind not in rules.info.kinds:
            raise GameError("this game is not available here")
        members = conversation.active_member_ids()
        lobby = rules.info.lobby
        if len(members) < rules.info.min_players or (not lobby and len(members) > rules.info.max_players):
            raise GameError("wrong number of players")
        try:
            checked = rules.check_options(options)
            secret = rules.check_setup(setup, checked)
        except IllegalMove as err:
            raise InvalidInput(str(err)) from err

        def _open_count(db: sqlite3.Connection) -> int:
            return int(
                db.execute(
                    "SELECT COUNT(*) FROM games g JOIN messages m ON m.id = g.message_id "
                    "WHERE g.conversation_id = ? AND g.game_type = ? AND g.status = ? AND g.invited_by = ? "
                    "AND m.deleted_at IS NULL",
                    (conversation_id, game_type, STATUS_INVITED, user_id),
                ).fetchone()[0]
            )

        if await self._db(_open_count):
            raise GameError("an invitation for this game is already waiting")
        now = time.time()
        game: dict[str, Any] = {
            "id": uuid.uuid4().hex,
            "conversation_id": conversation_id,
            "message_id": None,
            "type": game_type,
            "options": checked,
            "invited_by": user_id,
            "players": [user_id] if lobby else [user_id, *[m for m in members if m != user_id]],
            "status": STATUS_INVITED,
            "state": None,
            "draw_offer": None,
            "created_at": now,
            "updated_at": now,
            "setup": secret,
        }
        # Stored text: shown in search and old clients; phones get a translated one.
        text = f"🎲 {game_name(game_type, 'en')}"
        message = await self.manager.async_post(conversation, user_id, text, {"game": self.summary(game)})
        game["message_id"] = message["id"]
        await self._save(game)
        return self.view_for(game, user_id)

    async def async_get(self, user_id: str, game_id: str) -> dict[str, Any]:
        """Return a game as the user may see it."""
        game, _ = await self._game_for(user_id, game_id)
        return self.view_for(game, user_id)

    async def async_respond(self, user_id: str, game_id: str, action: str) -> dict[str, Any]:
        """Accept or decline an invitation, or cancel an own one.

        Group games: ``join`` and ``leave`` for members, ``start`` for the starter.
        """
        async with self._lock(game_id):
            game, conversation = await self._game_for(user_id, game_id)
            if game["status"] != STATUS_INVITED:
                raise GameError("the invitation is no longer open")
            rules = self.rules.get(game["type"])
            inviter = game["invited_by"] == user_id
            if rules is not None and rules.info.lobby and action != "cancel":
                self._lobby_action(game, conversation, user_id, action, rules)
            elif action == "cancel":
                if not inviter:
                    raise Forbidden("only the inviter can cancel")
                game["status"] = STATUS_CANCELLED
            elif inviter or user_id not in game["players"]:
                raise Forbidden("only the invited player can answer")
            elif action == "decline":
                game["status"] = STATUS_DECLINED
            elif action == "accept":
                rules = self._rules(game["type"])
                # Who starts (and plays white) is decided by lot.
                self._rng.shuffle(game["players"])
                game["state"] = rules.new_state(len(game["players"]), game["options"], self._rng)
                game["status"] = STATUS_ACTIVE
            else:
                raise InvalidInput("invalid action")
            await self._save(game)
            await self._publish(game, conversation)
        if game["status"] == STATUS_DECLINED:
            await self._notify(conversation, game, game["invited_by"], "declined", name_of=user_id)
        elif game["status"] == STATUS_ACTIVE:
            if rules is not None and rules.info.lobby:
                for player in game["players"]:
                    if player != user_id and player not in self.summary(game)["turn"]:
                        await self._notify(conversation, game, player, "started")
            await self._notify_turns(conversation, game, acting=user_id)
        return self.view_for(game, user_id)

    def _lobby_action(
        self, game: dict[str, Any], conversation: Conversation, user_id: str, action: str, rules: GameRules
    ) -> None:
        """Join, leave or start a group game that is still gathering players."""
        players: list[str] = game["players"]
        if action == "join":
            if user_id in players:
                raise GameError("you have already joined")
            if len(players) >= rules.info.max_players:
                raise GameError("the game is full")
            players.append(user_id)
            # Everyone is in: no need to wait for the starter.
            everyone = set(players) >= set(conversation.active_member_ids())
            if everyone and len(players) >= rules.info.min_players:
                self._start(game, rules)
        elif action == "leave":
            if user_id not in players or user_id == game["invited_by"]:
                raise GameError("you have not joined")
            players.remove(user_id)
        elif action == "start":
            if user_id != game["invited_by"]:
                raise Forbidden("only the starter can start")
            if len(players) < rules.info.min_players:
                raise GameError("not enough players yet")
            self._start(game, rules)
        else:
            raise InvalidInput("invalid action")

    def _start(self, game: dict[str, Any], rules: GameRules) -> None:
        # The starter keeps seat 0 (the host); the rules draw the turn order.
        try:
            game["state"] = rules.start(len(game["players"]), game["options"], game["setup"], self._rng)
        except IllegalMove as err:
            raise GameError(str(err)) from err
        game["status"] = STATUS_ACTIVE

    async def async_move(self, user_id: str, game_id: str, move: dict[str, Any]) -> dict[str, Any]:
        """Validate and apply a move."""
        async with self._lock(game_id):
            game, conversation = await self._game_for(user_id, game_id)
            if game["status"] != STATUS_ACTIVE:
                raise GameError("the game is not running")
            seat = self._seat(game, user_id)
            if seat is None:
                raise Forbidden("you are not playing in this game")
            rules = self._rules(game["type"])
            try:
                game["state"] = rules.apply(game["state"], seat, move, self._rng)
            except IllegalMove as err:
                raise GameError(str(err)) from err
            game["draw_offer"] = None
            if rules.outcome(game["state"]) is not None:
                game["status"] = STATUS_FINISHED
            await self._save(game)
            await self._publish(game, conversation)
        await self._after_change(conversation, game, user_id)
        return self.view_for(game, user_id)

    async def async_resign(self, user_id: str, game_id: str) -> dict[str, Any]:
        """Give up; with two players the other one wins."""
        async with self._lock(game_id):
            game, conversation = await self._game_for(user_id, game_id)
            seat = self._seat(game, user_id)
            if game["status"] != STATUS_ACTIVE or seat is None:
                raise GameError("the game is not running")
            rules = self._rules(game["type"])
            if isinstance(rules, GroupRules):
                # The others play on without the one who quit.
                game["state"] = rules.drop(game["state"], seat, self._rng)
                if rules.outcome(game["state"]) is not None:
                    game["status"] = STATUS_FINISHED
            else:
                winner = 1 - seat if len(game["players"]) == 2 else None
                game["state"] = {**game["state"], "result": {"winner": winner, "reason": "resigned"}}
                game["status"] = STATUS_FINISHED
            game["draw_offer"] = None
            await self._save(game)
            await self._publish(game, conversation)
        await self._after_change(conversation, game, user_id)
        return self.view_for(game, user_id)

    async def async_draw(self, user_id: str, game_id: str, action: str) -> dict[str, Any]:
        """Offer, accept or decline a draw."""
        async with self._lock(game_id):
            game, conversation = await self._game_for(user_id, game_id)
            seat = self._seat(game, user_id)
            if game["status"] != STATUS_ACTIVE or seat is None:
                raise GameError("the game is not running")
            if not self._rules(game["type"]).info.draw_offers:
                raise GameError("draws cannot be offered in this game")
            offer = game["draw_offer"]
            if action == "offer":
                if offer is not None:
                    raise GameError("a draw is already offered")
                game["draw_offer"] = user_id
            elif offer is None or offer == user_id:
                raise GameError("there is no draw offer to answer")
            elif action == "accept":
                game["state"] = {**game["state"], "result": {"winner": None, "reason": "agreed"}}
                game["status"] = STATUS_FINISHED
                game["draw_offer"] = None
            else:
                game["draw_offer"] = None
            await self._save(game)
            await self._publish(game, conversation)
        if game["status"] == STATUS_FINISHED:
            await self._after_change(conversation, game, user_id)
        return self.view_for(game, user_id)

    # -- notifications -----------------------------------------------------

    async def _after_change(self, conversation: Conversation, game: dict[str, Any], acting: str) -> None:
        if game["status"] == STATUS_FINISHED:
            summary = self.summary(game)
            for user_id in game["players"]:
                if user_id == acting:
                    continue
                if summary["winner"] is None:
                    await self._notify(conversation, game, user_id, "draw")
                elif summary["winner"] == user_id:
                    await self._notify(conversation, game, user_id, "won")
                else:
                    await self._notify(conversation, game, user_id, "lost", name_of=summary["winner"])
        else:
            await self._notify_turns(conversation, game, acting)

    async def _notify_turns(self, conversation: Conversation, game: dict[str, Any], acting: str) -> None:
        now = time.monotonic()
        for user_id in self.summary(game)["turn"]:
            if user_id == acting:
                continue
            key = (user_id, game["id"])
            if now - self._last_turn_notice.get(key, -1e9) < TURN_NOTIFY_SECONDS:
                continue
            if await self._notify(conversation, game, user_id, "your_turn"):
                self._last_turn_notice[key] = now

    async def _notify(
        self,
        conversation: Conversation,
        game: dict[str, Any],
        user_id: str,
        key: str,
        name_of: str | None = None,
    ) -> bool:
        """Send a quiet notification about a game; return True if sent."""
        member = conversation.member(user_id)
        if member is None or not member.active or member.muted:
            return False
        if self.manager.is_viewing(user_id, conversation.id):
            return False
        language = await self.manager.async_language_for(user_id)
        text = strings_for(language)[key].format(
            game=game_name(game["type"], language),
            name=self.manager.display_name(name_of) if name_of else "",
        )
        sender = next((p for p in game["players"] if p != user_id), game["invited_by"])
        return await self.notifier.async_notify_quiet(
            conversation, user_id, sender, text, f"game_{game['id']}"
        )
