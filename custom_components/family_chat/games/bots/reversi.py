"""Reversi bot: corner-aware position weights, mobility and alpha-beta search."""

from __future__ import annotations

import random
import time

from ..base import Move, State
from ..reversi import SIZE, flips, legal_moves
from . import EASY, HARD, Bot, pick_best

WEIGHTS = (
    (100, -20, 10, 5, 5, 10, -20, 100),
    (-20, -50, -2, -2, -2, -2, -50, -20),
    (10, -2, 1, 1, 1, 1, -2, 10),
    (5, -2, 1, 0, 0, 1, -2, 5),
    (5, -2, 1, 0, 0, 1, -2, 5),
    (10, -2, 1, 1, 1, 1, -2, 10),
    (-20, -50, -2, -2, -2, -2, -50, -20),
    (100, -20, 10, 5, 5, 10, -20, 100),
)
DEPTH = {"medium": 2, HARD: 5}
TIME_LIMIT = 2.5
WIN = 100_000

Board = list[list[int | None]]


class _Timeout(Exception):
    pass


def _play(board: Board, row: int, col: int, seat: int) -> Board:
    new = [list(r) for r in board]
    new[row][col] = seat
    for r, c in flips(board, row, col, seat):
        new[r][c] = seat
    return new


def _evaluate(board: Board, seat: int) -> int:
    score = 0
    mine = theirs = 0
    for r in range(SIZE):
        for c in range(SIZE):
            cell = board[r][c]
            if cell == seat:
                score += WEIGHTS[r][c]
                mine += 1
            elif cell is not None:
                score -= WEIGHTS[r][c]
                theirs += 1
    if mine + theirs > 52:  # the end is near: discs count
        score += 10 * (mine - theirs)
    score += 5 * (len(legal_moves(board, seat)) - len(legal_moves(board, 1 - seat)))
    return score


def _final(board: Board, seat: int) -> int:
    cells = [cell for row in board for cell in row]
    diff = cells.count(seat) - cells.count(1 - seat)
    return WIN + diff if diff > 0 else -WIN + diff if diff < 0 else 0


def _negamax(
    board: Board, turn: int, depth: int, alpha: int, beta: int, deadline: float, passed: bool
) -> int:
    if time.monotonic() > deadline:
        raise _Timeout
    if depth == 0:
        return _evaluate(board, turn)
    moves = legal_moves(board, turn)
    if not moves:
        if passed:
            return _final(board, turn)
        return -_negamax(board, 1 - turn, depth, -beta, -alpha, deadline, True)
    moves.sort(key=lambda m: -WEIGHTS[m[0]][m[1]])
    best = -WIN * 2
    for r, c in moves:
        value = -_negamax(_play(board, r, c, turn), 1 - turn, depth - 1, -beta, -alpha, deadline, False)
        best = max(best, value)
        alpha = max(alpha, value)
        if alpha >= beta:
            break
    return best


class ReversiBot(Bot):
    """Easy is greedy and careless; medium and hard search."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        board: Board = [list(row) for row in state["board"]]
        moves = legal_moves(board, seat)
        if level == EASY:
            if rng.random() < 0.3:
                r, c = rng.choice(moves)
            else:
                r, c = pick_best([(len(flips(board, r, c, seat)), (r, c)) for r, c in moves], rng)
            return {"row": r, "col": c}
        deadline = time.monotonic() + TIME_LIMIT
        best = [(0, (r, c)) for r, c in moves]
        for depth in range(1, DEPTH.get(level, 2) + 1):
            try:
                best = [
                    (
                        -_negamax(
                            _play(board, r, c, seat), 1 - seat, depth - 1, -WIN * 2, WIN * 2, deadline, False
                        ),
                        (r, c),
                    )
                    for r, c in moves
                ]
            except _Timeout:
                break
        r, c = pick_best(best, rng)
        return {"row": r, "col": c}


BOT = ReversiBot()
