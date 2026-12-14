"""Tic-tac-toe bot: perfect play on 3x3 (hard), window scoring on 15x15."""

from __future__ import annotations

from functools import cache
import random

from ..base import Move, State
from . import EASY, HARD, Bot, pick_best

DIRECTIONS = ((0, 1), (1, 0), (1, 1), (1, -1))
# Worth of a five-cell window holding this many of one player's stones only.
WINDOW_VALUE = (0, 1, 12, 150, 4000, 1_000_000)

Board = tuple[int, ...]  # 9 cells: -1 empty, 0 / 1 seat


def _small_winner(board: Board) -> int | None:
    for a, b, c in (
        (0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8), (0, 4, 8), (2, 4, 6)
    ):  # fmt: skip
        if board[a] != -1 and board[a] == board[b] == board[c]:
            return board[a]
    return None


@cache
def _minimax(board: Board, turn: int) -> int:
    """Return +1 if ``turn`` (to move) wins with best play, 0 draw, -1 loss."""
    winner = _small_winner(board)
    if winner is not None:
        return 1 if winner == turn else -1
    if -1 not in board:
        return 0
    best = -2
    for i, cell in enumerate(board):
        if cell == -1:
            child = (*board[:i], turn, *board[i + 1 :])
            best = max(best, -_minimax(child, 1 - turn))
            if best == 1:
                break
    return best


def _small(board: list[list[int | None]], seat: int, level: str, rng: random.Random) -> int:
    cells: Board = tuple(-1 if c is None else c for row in board for c in row)
    free = [i for i, c in enumerate(cells) if c == -1]

    def wins(index: int, who: int) -> bool:
        return _small_winner((*cells[:index], who, *cells[index + 1 :])) == who

    if level == HARD:
        scored = [(-_minimax((*cells[:i], seat, *cells[i + 1 :]), 1 - seat), i) for i in free]
        return pick_best(scored, rng)
    winning = [i for i in free if wins(i, seat)]
    blocking = [i for i in free if wins(i, 1 - seat)]
    if level == EASY:
        # Sees a win half the time and never thinks about defending.
        if winning and rng.random() < 0.5:
            return rng.choice(winning)
        return rng.choice(free)
    if winning:
        return rng.choice(winning)
    if blocking:
        return rng.choice(blocking)
    if 4 in free and rng.random() < 0.7:
        return 4
    return rng.choice(free)


def _cell_score(board: list[list[int | None]], row: int, col: int, who: int, win: int) -> int:
    """Return the worth for ``who`` of placing a stone at (row, col)."""
    size = len(board)
    total = 0
    for dr, dc in DIRECTIONS:
        for start in range(-win + 1, 1):
            count = 0
            for k in range(start, start + win):
                r, c = row + k * dr, col + k * dc
                if not (0 <= r < size and 0 <= c < size):
                    count = -1
                    break
                cell = board[r][c]
                if k == 0:
                    continue
                if cell is None:
                    continue
                if cell != who:
                    count = -1
                    break
                count += 1
            if count >= 0:
                total += WINDOW_VALUE[min(count + 1, 5)]
    return total


def _candidates(board: list[list[int | None]]) -> list[tuple[int, int]]:
    size = len(board)
    stones = [(r, c) for r in range(size) for c in range(size) if board[r][c] is not None]
    if not stones:
        return [(size // 2, size // 2)]
    near = set()
    for r, c in stones:
        for dr in range(-2, 3):
            for dc in range(-2, 3):
                rr, cc = r + dr, c + dc
                if 0 <= rr < size and 0 <= cc < size and board[rr][cc] is None:
                    near.add((rr, cc))
    return sorted(near)


def _scored(board: list[list[int | None]], seat: int, win: int) -> list[tuple[float, tuple[int, int]]]:
    result = []
    for r, c in _candidates(board):
        attack = _cell_score(board, r, c, seat, win)
        defend = _cell_score(board, r, c, 1 - seat, win)
        result.append((attack + 0.8 * defend, (r, c)))
    return result


def _large(
    board: list[list[int | None]], seat: int, win: int, level: str, rng: random.Random
) -> tuple[int, int]:
    scored = _scored(board, seat, win)
    scored.sort(key=lambda item: item[0], reverse=True)
    if level == EASY:
        # A finishing move is still taken; otherwise one of the better moves.
        if scored[0][0] >= WINDOW_VALUE[5]:
            return scored[0][1]
        return rng.choice(scored[: min(6, len(scored))])[1]
    if level == HARD and scored[0][0] < WINDOW_VALUE[5]:
        # Look one reply ahead among the best candidates.
        best: list[tuple[float, tuple[int, int]]] = []
        for score, (r, c) in scored[:10]:
            board[r][c] = seat
            reply = max((s for s, _ in _scored(board, 1 - seat, win)), default=0)
            board[r][c] = None
            best.append((score - 0.6 * reply, (r, c)))
        return pick_best(best, rng)
    return pick_best(scored, rng)


class TicTacToeBot(Bot):
    """Plays both board sizes."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        board = [list(row) for row in state["board"]]
        if len(board) == 3:
            index = _small(board, seat, level, rng)
            return {"row": index // 3, "col": index % 3}
        row, col = _large(board, seat, state["win_length"], level, rng)
        return {"row": row, "col": col}


BOT = TicTacToeBot()
