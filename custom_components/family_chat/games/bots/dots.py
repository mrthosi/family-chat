"""Dots and boxes bot: takes boxes, avoids giving them away, then gives the fewest."""

from __future__ import annotations

import copy
import random

from ..base import Move, State
from . import EASY, HARD, Bot

Line = tuple[str, int, int]


def _lines(state: State) -> list[Line]:
    n = state["size"]
    result: list[Line] = []
    result += [("h", r, c) for r in range(n + 1) for c in range(n) if state["h"][r][c] is None]
    result += [("v", r, c) for r in range(n) for c in range(n + 1) if state["v"][r][c] is None]
    return result


def _boxes_of(state: State, line: Line) -> list[tuple[int, int]]:
    n = state["size"]
    kind, r, c = line
    near = [(r - 1, c), (r, c)] if kind == "h" else [(r, c - 1), (r, c)]
    return [(br, bc) for br, bc in near if 0 <= br < n and 0 <= bc < n]


def _sides(state: State, r: int, c: int) -> int:
    return sum(
        line is not None
        for line in (state["h"][r][c], state["h"][r + 1][c], state["v"][r][c], state["v"][r][c + 1])
    )


def _closes(state: State, line: Line) -> int:
    """Return how many boxes drawing the line completes."""
    return sum(1 for r, c in _boxes_of(state, line) if _sides(state, r, c) == 3)


def _gives(state: State, line: Line) -> bool:
    """Return True if the line makes a box with three sides (without completing one)."""
    return any(_sides(state, r, c) == 2 for r, c in _boxes_of(state, line))


def _draw(state: State, line: Line) -> None:
    kind, r, c = line
    state[kind][r][c] = 0


def _given_away(state: State, line: Line) -> int:
    """Return how many boxes the opponent can take in a row after this line."""
    work = {"size": state["size"], "h": copy.deepcopy(state["h"]), "v": copy.deepcopy(state["v"])}
    _draw(work, line)
    taken = 0
    while True:
        closing = next((m for m in _lines(work) if _closes(work, m)), None)
        if closing is None:
            return taken
        taken += _closes(work, closing)
        _draw(work, closing)


class DotsBot(Bot):
    """Easy misses chances; medium plays safe; hard also limits what it gives away."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        lines = _lines(state)
        closing = [line for line in lines if _closes(state, line)]
        safe = [line for line in lines if not _closes(state, line) and not _gives(state, line)]
        if level == EASY:
            if closing and rng.random() < 0.7:
                return self._move(rng.choice(closing))
            if safe and rng.random() < 0.5:
                return self._move(rng.choice(safe))
            return self._move(rng.choice(lines))
        if closing:
            return self._move(rng.choice(closing))
        if safe:
            return self._move(rng.choice(safe))
        if level == HARD:
            costs = [(_given_away(state, line), line) for line in lines]
            least = min(cost for cost, _ in costs)
            return self._move(rng.choice([line for cost, line in costs if cost == least]))
        return self._move(rng.choice(lines))

    @staticmethod
    def _move(line: Line) -> Move:
        kind, r, c = line
        return {"dir": kind, "row": r, "col": c}


BOT = DotsBot()
