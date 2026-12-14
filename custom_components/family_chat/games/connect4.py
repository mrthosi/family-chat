"""Connect four: drop discs into a 7x6 grid, four in a row wins."""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GameRules, IllegalMove, Move, State, finish, int_field
from .tictactoe import line_through

COLUMNS = 7
ROWS = 6


class ConnectFour(GameRules):
    """Discs fall to the lowest free cell of the chosen column."""

    info = GameInfo(id="connect4")

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        # Row 0 is the top row.
        return {
            "board": [[None] * COLUMNS for _ in range(ROWS)],
            "turn": 0,
            "last": None,
            "line": None,
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        return [] if state["result"] else [state["turn"]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        board = state["board"]
        col = int_field(move, "col", 0, COLUMNS)
        free = [r for r in range(ROWS) if board[r][col] is None]
        if not free:
            raise IllegalMove("column is full")
        row = free[-1]
        board[row][col] = seat
        state["last"] = [row, col]
        if line := line_through(board, row, col, 4):
            state["line"] = line
            finish(state, seat, "line")
        elif all(board[0][c] is not None for c in range(COLUMNS)):
            finish(state, None, "full")
        else:
            state["turn"] = 1 - seat


RULES = ConnectFour()
