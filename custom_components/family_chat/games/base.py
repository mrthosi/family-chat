"""Common interface of the game rule modules.

Rule modules are plain Python without Home Assistant imports, so they can be
unit tested in isolation. A game state is a JSON-serialisable dict; ``apply``
returns a new state and never changes the one it was given. Players are
identified by their seat index (0, 1, ...).
"""

from __future__ import annotations

import copy
from dataclasses import dataclass, field
import random
from typing import Any

State = dict[str, Any]
Move = dict[str, Any]


class IllegalMove(Exception):
    """The move is not allowed in the current position."""


@dataclass(frozen=True, slots=True)
class GameInfo:
    """Static description of a game."""

    id: str
    min_players: int = 2
    max_players: int = 2
    # Conversation kinds the game can be started in.
    kinds: tuple[str, ...] = ("direct",)
    # option name -> allowed values; the first value is the default.
    options: dict[str, tuple[Any, ...]] = field(default_factory=dict)
    # Players may offer a draw to each other.
    draw_offers: bool = False
    # Group game: the starter announces it, members join, and the starter
    # starts it. The starter keeps seat 0 (the "host").
    lobby: bool = False
    # Secret text fields given when the game is created (e.g. an own word);
    # they are stored apart from the public options. name -> required.
    setup: dict[str, bool] = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class Outcome:
    """How a finished game ended."""

    winner: int | None  # seat index, None for a draw
    reason: str  # e.g. "line", "checkmate", "stalemate", "score"


class GameRules:
    """Base class of every game."""

    info: GameInfo

    def default_options(self) -> dict[str, Any]:
        """Return the default value of every option."""
        return {name: values[0] for name, values in self.info.options.items()}

    def check_options(self, options: dict[str, Any] | None) -> dict[str, Any]:
        """Return complete options, rejecting unknown names and values."""
        result = self.default_options()
        for name, value in (options or {}).items():
            allowed = self.info.options.get(name)
            if allowed is None or value not in allowed:
                raise IllegalMove(f"invalid option {name}")
            result[name] = value
        return result

    def check_setup(self, setup: dict[str, Any] | None, options: dict[str, Any]) -> dict[str, str]:
        """Return the cleaned secret setup fields, rejecting bad input."""
        result: dict[str, str] = {}
        given = setup or {}
        for name in given:
            if name not in self.info.setup:
                raise IllegalMove(f"invalid {name}")
        for name, required in self.info.setup.items():
            value = given.get(name)
            if value is None or (isinstance(value, str) and not value.strip()):
                if required:
                    raise IllegalMove(f"missing {name}")
                continue
            if not isinstance(value, str) or len(value) > 200:
                raise IllegalMove(f"invalid {name}")
            result[name] = " ".join(value.split())
        return result

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        """Return the starting position."""
        raise NotImplementedError

    def start(
        self, players: int, options: dict[str, Any], setup: dict[str, str], rng: random.Random
    ) -> State:
        """Return the starting position of a game with secret setup fields."""
        return self.new_state(players, options, rng)

    def to_move(self, state: State) -> list[int]:
        """Return the seats that have to act now (empty once finished)."""
        raise NotImplementedError

    def apply(self, state: State, seat: int, move: Move, rng: random.Random) -> State:
        """Validate and apply a move; raise IllegalMove if it is not allowed."""
        self.require_turn(state, seat)
        new = copy.deepcopy(state)
        self._apply(new, seat, move, rng)
        return new

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        """Change ``state`` in place (it is already a copy)."""
        raise NotImplementedError

    def outcome(self, state: State) -> Outcome | None:
        """Return the outcome once the game is over."""
        result = state.get("result")
        if result is None:
            return None
        return Outcome(result["winner"], result["reason"])

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        """Return what a seat (None: a spectator) may see of the state."""
        return state

    def deadline(self, state: State) -> float | None:
        """Return when (Unix time) the game moves on by itself; None: it never does."""
        return None

    def timeout(self, state: State, rng: random.Random) -> State:
        """Return the state after the deadline has passed (a timed game must override it)."""
        raise NotImplementedError

    # helpers ---------------------------------------------------------------

    def require_turn(self, state: State, seat: int) -> None:
        """Raise IllegalMove unless the seat has to act."""
        if self.outcome(state) is not None:
            raise IllegalMove("the game is over")
        if seat not in self.to_move(state):
            raise IllegalMove("not your turn")


class GroupRules(GameRules):
    """Base of the group games.

    Seat 0 is the host (the starter). The state keeps ``left``: seats that
    quit. The host may skip whoever the game is waiting for, so one absent
    player cannot hold up the others.
    """

    def apply(self, state: State, seat: int, move: Move, rng: random.Random) -> State:
        """Handle the host's skip, otherwise a normal move."""
        if move.get("skip") is True:
            if self.outcome(state) is not None:
                raise IllegalMove("the game is over")
            if seat != 0:
                raise IllegalMove("only the host can skip")
            new = copy.deepcopy(state)
            self._skip(new, rng)
            return new
        return super().apply(state, seat, move, rng)

    def _skip(self, state: State, rng: random.Random) -> None:
        """Stop waiting for the seats that have to act now."""
        raise IllegalMove("nothing to skip")

    def drop(self, state: State, seat: int, rng: random.Random) -> State:
        """Return the state after a seat quit; the others play on."""
        new = copy.deepcopy(state)
        if seat not in new["left"]:
            new["left"].append(seat)
        self._dropped(new, seat, rng)
        return new

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        """Adjust the state after ``seat`` was added to ``left``."""

    @staticmethod
    def active_seats(state: State, seats: list[int]) -> list[int]:
        """Return the seats of a list that have not quit."""
        return [seat for seat in seats if seat not in state["left"]]

    @staticmethod
    def finish_by_score(state: State, scores: list[int], seats: list[int], reason: str = "score") -> None:
        """Finish with the best score among ``seats``; a shared best is a draw."""
        if not seats:
            finish(state, None, "abandoned")
            return
        best = max(scores[seat] for seat in seats)
        top = [seat for seat in seats if scores[seat] == best]
        finish(state, top[0] if len(top) == 1 else None, reason)


def text_field(move: Move, name: str, limit: int = 200) -> str:
    """Return a non-empty, single-line text field of a move."""
    value = move.get(name)
    if not isinstance(value, str):
        raise IllegalMove(f"invalid {name}")
    value = " ".join(value.split())
    if not value or len(value) > limit:
        raise IllegalMove(f"invalid {name}")
    return value


def next_in_order(order: list[int], current: int, skip: list[int]) -> int:
    """Return the index in ``order`` after ``current`` whose seat is not in ``skip`` (-1: none)."""
    count = len(order)
    for step in range(1, count + 1):
        index = (current + step) % count
        if order[index] not in skip:
            return index
    return -1


def finish(state: State, winner: int | None, reason: str) -> None:
    """Record the outcome in a state."""
    state["result"] = {"winner": winner, "reason": reason}


def finish_team(state: State, winners: list[int], reason: str) -> None:
    """Record a team outcome: every seat in ``winners`` won (empty: a draw)."""
    state["result"] = {
        "winner": winners[0] if len(winners) == 1 else None,
        "reason": reason,
        "winners": winners,
    }


def int_field(move: Move, name: str, low: int, high: int) -> int:
    """Return an integer field of a move in [low, high), rejecting bad input."""
    value = move.get(name)
    if not isinstance(value, int) or isinstance(value, bool) or not low <= value < high:
        raise IllegalMove(f"invalid {name}")
    return value
