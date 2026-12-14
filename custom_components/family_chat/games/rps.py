"""Rock, paper, scissors: both choose in secret; first to win the most rounds."""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GameRules, IllegalMove, Move, State, finish

CHOICES = ("rock", "paper", "scissors")
BEATS = {"rock": "scissors", "paper": "rock", "scissors": "paper"}


class RockPaperScissors(GameRules):
    """``rounds`` is the best-of count; tied rounds do not count."""

    info = GameInfo(id="rps", options={"rounds": (3, 1, 5)})

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        return {
            "rounds": options["rounds"],
            "picks": [None, None],
            "history": [],  # [[pick0, pick1, winner seat or None], ...]
            "scores": [0, 0],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [seat for seat, pick in enumerate(state["picks"]) if pick is None]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        choice = move.get("choice")
        if choice not in CHOICES:
            raise IllegalMove("invalid choice")
        state["picks"][seat] = choice
        if None in state["picks"]:
            return
        first, second = state["picks"]
        winner = None if first == second else (0 if BEATS[first] == second else 1)
        state["history"].append([first, second, winner])
        state["picks"] = [None, None]
        if winner is not None:
            state["scores"][winner] += 1
            if state["scores"][winner] > state["rounds"] // 2:
                finish(state, winner, "score")

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        # Only whether the others have picked, never what.
        picks = [pick if s == seat else ("hidden" if pick else None) for s, pick in enumerate(state["picks"])]
        return {**state, "picks": picks}


RULES = RockPaperScissors()
