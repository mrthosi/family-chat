"""Tic-tac-toe: three in a row on 3x3, or five in a row (gomoku) on 15x15."""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GameRules, IllegalMove, Move, State, finish, int_field

DIRECTIONS = ((0, 1), (1, 0), (1, 1), (1, -1))


def line_through(board: list[list[Any]], row: int, col: int, length: int) -> list[list[int]] | None:
    """Return the cells of a line of ``length`` through (row, col), if any."""
    size = len(board)
    owner = board[row][col]
    for dr, dc in DIRECTIONS:
        cells = [[row, col]]
        for sign in (1, -1):
            r, c = row + sign * dr, col + sign * dc
            while 0 <= r < size and 0 <= c < len(board[0]) and board[r][c] == owner:
                cells.append([r, c])
                r, c = r + sign * dr, c + sign * dc
        if len(cells) >= length:
            return sorted(cells)
    return None


class TicTacToe(GameRules):
    """Players take turns marking an empty cell."""

    info = GameInfo(id="tictactoe", options={"size": (3, 15)})

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        size = options["size"]
        return {
            "board": [[None] * size for _ in range(size)],
            "win_length": 3 if size == 3 else 5,
            "turn": 0,
            "last": None,
            "line": None,
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        return [] if state["result"] else [state["turn"]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        board = state["board"]
        row = int_field(move, "row", 0, len(board))
        col = int_field(move, "col", 0, len(board))
        if board[row][col] is not None:
            raise IllegalMove("cell is taken")
        board[row][col] = seat
        state["last"] = [row, col]
        if line := line_through(board, row, col, state["win_length"]):
            state["line"] = line
            finish(state, seat, "line")
        elif all(cell is not None for r in board for cell in r):
            finish(state, None, "full")
        else:
            state["turn"] = 1 - seat


RULES = TicTacToe()
