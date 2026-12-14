"""Connect four bot: alpha-beta search with a time limit."""

from __future__ import annotations

import random
import time

from ..base import Move, State
from . import EASY, HARD, Bot, pick_best

COLUMNS = 7
ROWS = 6
ORDER = (3, 2, 4, 1, 5, 0, 6)  # centre first: better pruning
DEPTH = {EASY: 2, "medium": 4, HARD: 8}
TIME_LIMIT = {EASY: 0.5, "medium": 1.0, HARD: 2.5}
WIN = 1_000_000

# Every line of four cells, as lists of (row, col).
WINDOWS: list[list[tuple[int, int]]] = []
for _r in range(ROWS):
    for _c in range(COLUMNS):
        for _dr, _dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
            _cells = [(_r + k * _dr, _c + k * _dc) for k in range(4)]
            if all(0 <= r < ROWS and 0 <= c < COLUMNS for r, c in _cells):
                WINDOWS.append(_cells)


class _Timeout(Exception):
    pass


def _wins(board: list[list[int | None]], row: int, col: int) -> bool:
    who = board[row][col]
    for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
        count = 1
        for sign in (1, -1):
            r, c = row + sign * dr, col + sign * dc
            while 0 <= r < ROWS and 0 <= c < COLUMNS and board[r][c] == who:
                count += 1
                r, c = r + sign * dr, c + sign * dc
        if count >= 4:
            return True
    return False


def _evaluate(board: list[list[int | None]], seat: int) -> int:
    score = 0
    for r in range(ROWS):
        if board[r][3] == seat:
            score += 3
        elif board[r][3] is not None:
            score -= 3
    for cells in WINDOWS:
        mine = theirs = 0
        for r, c in cells:
            cell = board[r][c]
            if cell is None:
                continue
            if cell == seat:
                mine += 1
            else:
                theirs += 1
        if mine and not theirs:
            score += (0, 1, 4, 20)[mine]
        elif theirs and not mine:
            score -= (0, 1, 5, 25)[theirs]
    return score


class _Search:
    def __init__(self, board: list[list[int | None]], deadline: float) -> None:
        self.board = board
        self.deadline = deadline
        self.nodes = 0

    def drop(self, col: int, who: int) -> int:
        for row in range(ROWS - 1, -1, -1):
            if self.board[row][col] is None:
                self.board[row][col] = who
                return row
        return -1

    def negamax(self, turn: int, depth: int, alpha: int, beta: int, ply: int) -> int:
        self.nodes += 1
        if self.nodes % 512 == 0 and time.monotonic() > self.deadline:
            raise _Timeout
        if depth == 0:
            return _evaluate(self.board, turn)
        moves = [c for c in ORDER if self.board[0][c] is None]
        if not moves:
            return 0
        for col in moves:
            row = self.drop(col, turn)
            if _wins(self.board, row, col):
                self.board[row][col] = None
                return WIN - ply
            self.board[row][col] = None
        best = -WIN * 2
        for col in moves:
            row = self.drop(col, turn)
            value = -self.negamax(1 - turn, depth - 1, -beta, -alpha, ply + 1)
            self.board[row][col] = None
            if value > best:
                best = value
            alpha = max(alpha, value)
            if alpha >= beta:
                break
        return best

    def root(self, seat: int, depth: int) -> list[tuple[float, int]]:
        scored = []
        for col in [c for c in ORDER if self.board[0][c] is None]:
            row = self.drop(col, seat)
            if _wins(self.board, row, col):
                value = WIN
            else:
                value = -self.negamax(1 - seat, depth - 1, -WIN * 2, WIN * 2, 1)
            self.board[row][col] = None
            scored.append((value, col))
        return scored


class ConnectFourBot(Bot):
    """Deeper search on higher levels; the easy bot also blunders on purpose."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        board = [list(row) for row in state["board"]]
        free = [c for c in range(COLUMNS) if board[0][c] is None]
        if level == EASY and rng.random() < 0.3:
            return {"col": rng.choice(free)}
        search = _Search(board, time.monotonic() + TIME_LIMIT.get(level, 1.0))
        best: list[tuple[float, int]] = [(0, c) for c in free]
        for depth in range(1, DEPTH.get(level, 4) + 1):
            try:
                best = search.root(seat, depth)
            except _Timeout:
                break
            if max(score for score, _ in best) >= WIN - 50:
                break
        return {"col": pick_best(best, rng)}


BOT = ConnectFourBot()
