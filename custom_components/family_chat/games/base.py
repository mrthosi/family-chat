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

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        """Return the starting position."""
        raise NotImplementedError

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

    # helpers ---------------------------------------------------------------

    def require_turn(self, state: State, seat: int) -> None:
        """Raise IllegalMove unless the seat has to act."""
        if self.outcome(state) is not None:
            raise IllegalMove("the game is over")
        if seat not in self.to_move(state):
            raise IllegalMove("not your turn")


def finish(state: State, winner: int | None, reason: str) -> None:
    """Record the outcome in a state."""
    state["result"] = {"winner": winner, "reason": reason}


def int_field(move: Move, name: str, low: int, high: int) -> int:
    """Return an integer field of a move in [low, high), rejecting bad input."""
    value = move.get(name)
    if not isinstance(value, int) or isinstance(value, bool) or not low <= value < high:
        raise IllegalMove(f"invalid {name}")
    return value
