"""Dots and boxes: draw lines, close a box to score it and move again."""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GameRules, IllegalMove, Move, State, finish, int_field


class DotsAndBoxes(GameRules):
    """``size`` is the number of boxes per side."""

    info = GameInfo(id="dots", options={"size": (5, 3, 7)})

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        n = options["size"]
        return {
            "size": n,
            # h[r][c]: line from dot (r, c) to (r, c + 1); v[r][c]: (r, c) to (r + 1, c)
            "h": [[None] * n for _ in range(n + 1)],
            "v": [[None] * (n + 1) for _ in range(n)],
            "boxes": [[None] * n for _ in range(n)],
            "scores": [0] * players,
            "turn": 0,
            "last": None,
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        return [] if state["result"] else [state["turn"]]

    @staticmethod
    def _closed(state: State, r: int, c: int) -> bool:
        return all(
            line is not None
            for line in (state["h"][r][c], state["h"][r + 1][c], state["v"][r][c], state["v"][r][c + 1])
        )

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        n = state["size"]
        kind = move.get("dir")
        if kind == "h":
            row, col = int_field(move, "row", 0, n + 1), int_field(move, "col", 0, n)
            candidates = [(row - 1, col), (row, col)]
        elif kind == "v":
            row, col = int_field(move, "row", 0, n), int_field(move, "col", 0, n + 1)
            candidates = [(row, col - 1), (row, col)]
        else:
            raise IllegalMove("invalid dir")
        if state[kind][row][col] is not None:
            raise IllegalMove("line is taken")
        state[kind][row][col] = seat
        state["last"] = [kind, row, col]
        scored = 0
        for r, c in candidates:
            if 0 <= r < n and 0 <= c < n and state["boxes"][r][c] is None and self._closed(state, r, c):
                state["boxes"][r][c] = seat
                scored += 1
        state["scores"][seat] += scored
        if sum(state["scores"]) == n * n:
            a, b = state["scores"]
            finish(state, None if a == b else (0 if a > b else 1), "score")
        elif not scored:
            state["turn"] = (seat + 1) % len(state["scores"])


RULES = DotsAndBoxes()
