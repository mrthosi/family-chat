"""Reversi: outflank discs to turn them over; most discs wins."""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GameRules, IllegalMove, Move, State, finish, int_field

SIZE = 8
DIRECTIONS = tuple((dr, dc) for dr in (-1, 0, 1) for dc in (-1, 0, 1) if dr or dc)


def flips(board: list[list[Any]], row: int, col: int, seat: int) -> list[list[int]]:
    """Return the discs turned over if ``seat`` plays at (row, col)."""
    if board[row][col] is not None:
        return []
    result: list[list[int]] = []
    for dr, dc in DIRECTIONS:
        run: list[list[int]] = []
        r, c = row + dr, col + dc
        while 0 <= r < SIZE and 0 <= c < SIZE and board[r][c] == 1 - seat:
            run.append([r, c])
            r, c = r + dr, c + dc
        if run and 0 <= r < SIZE and 0 <= c < SIZE and board[r][c] == seat:
            result.extend(run)
    return result


def legal_moves(board: list[list[Any]], seat: int) -> list[list[int]]:
    """Return every cell where ``seat`` may play."""
    return [[r, c] for r in range(SIZE) for c in range(SIZE) if flips(board, r, c, seat)]


class Reversi(GameRules):
    """Dark (seat 0) starts; a player without a legal move passes automatically."""

    info = GameInfo(id="reversi")

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        board: list[list[Any]] = [[None] * SIZE for _ in range(SIZE)]
        board[3][3] = board[4][4] = 1
        board[3][4] = board[4][3] = 0
        return {"board": board, "turn": 0, "last": None, "flipped": [], "passed": False, "result": None}

    def to_move(self, state: State) -> list[int]:
        return [] if state["result"] else [state["turn"]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        board = state["board"]
        row = int_field(move, "row", 0, SIZE)
        col = int_field(move, "col", 0, SIZE)
        turned = flips(board, row, col, seat)
        if not turned:
            raise IllegalMove("move does not turn over any disc")
        board[row][col] = seat
        for r, c in turned:
            board[r][c] = seat
        state["last"] = [row, col]
        state["flipped"] = turned
        state["passed"] = False
        if legal_moves(board, 1 - seat):
            state["turn"] = 1 - seat
        elif legal_moves(board, seat):
            state["passed"] = True  # the opponent has to pass
        else:
            counts = self.counts(state)
            winner = None if counts[0] == counts[1] else (0 if counts[0] > counts[1] else 1)
            finish(state, winner, "score")

    @staticmethod
    def counts(state: State) -> list[int]:
        """Return the number of discs of each seat."""
        cells = [cell for row in state["board"] for cell in row]
        return [cells.count(0), cells.count(1)]

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        moves = legal_moves(state["board"], seat) if seat is not None and seat in self.to_move(state) else []
        return {**state, "counts": self.counts(state), "moves": moves}


RULES = Reversi()
