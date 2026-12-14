"""Chess bot: a small alpha-beta search with material and piece placement.

It plays like a beginner (easy) up to a casual club player (hard); a strong
engine would need a much faster move generator than this pure Python one.
"""

from __future__ import annotations

import random
import time
from typing import Any

from ..base import Move, State
from ..chess import ChessMove, _make, in_check, legal_moves, square_name
from . import EASY, HARD, Bot, pick_best

VALUES = {"p": 100, "n": 320, "b": 330, "r": 500, "q": 900, "k": 0}
MATE = 100_000
# Search depth (plies) and thinking time per level.
DEPTH = {EASY: 1, "medium": 2, HARD: 4}
TIME_LIMIT = {EASY: 1.0, "medium": 2.0, HARD: 4.0}
# The easy bot misjudges positions by up to this much.
EASY_NOISE = 120

# Bonus by square for white (a1 = 0); black uses the mirrored square.
_CENTRE = [min(f, 7 - f) + min(r, 7 - r) for r in range(8) for f in range(8)]
PST: dict[str, list[int]] = {
    "p": [0] * 8
    + [r * 6 + (8 if f in (3, 4) and r in (3, 4) else 0) for r in range(1, 7) for f in range(8)]
    + [0] * 8,
    "n": [c * 5 - 15 for c in _CENTRE],
    "b": [c * 3 - 6 for c in _CENTRE],
    "r": [10 if r == 6 else 0 for r in range(8) for _f in range(8)],
    "q": [c * 2 - 4 for c in _CENTRE],
    "k": [(-c * 4 + 10) for c in _CENTRE],  # keep the king out of the middle
}


class _Timeout(Exception):
    pass


def _evaluate(board: str, color: int) -> int:
    """Return the material and placement balance for ``color``."""
    score = 0
    for index, piece in enumerate(board):
        if piece == ".":
            continue
        kind = piece.lower()
        if piece.isupper():
            score += VALUES[kind] + PST[kind][index]
        else:
            score -= VALUES[kind] + PST[kind][(7 - index // 8) * 8 + index % 8]
    return score if color == 0 else -score


def _child(state: dict[str, Any], move: ChessMove) -> dict[str, Any]:
    after = _make(state, move)
    return {
        "board": after["board"],
        "castling": after["castling"],
        "ep": after["ep"],
        "turn": 1 - state["turn"],
    }


def _order(state: dict[str, Any], moves: list[ChessMove]) -> list[ChessMove]:
    board = state["board"]

    def key(move: ChessMove) -> int:
        target = board[move.dst]
        gain = VALUES[target.lower()] * 10 - VALUES[board[move.src].lower()] if target != "." else 0
        return -(gain + (800 if move.promotion == "q" else 0))

    return sorted(moves, key=key)


class _Search:
    def __init__(self, deadline: float) -> None:
        self.deadline = deadline
        self.nodes = 0

    def tick(self) -> None:
        self.nodes += 1
        if self.nodes % 256 == 0 and time.monotonic() > self.deadline:
            raise _Timeout

    def quiesce(self, state: dict[str, Any], alpha: int, beta: int, depth: int) -> int:
        """Look at captures only, so a position is not judged in the middle of an exchange."""
        self.tick()
        stand = _evaluate(state["board"], state["turn"])
        if stand >= beta or depth == 0:
            return stand
        alpha = max(alpha, stand)
        board = state["board"]
        captures = [m for m in legal_moves(state) if board[m.dst] != "." or m.promotion == "q"]
        for move in _order(state, captures):
            value = -self.quiesce(_child(state, move), -beta, -alpha, depth - 1)
            if value >= beta:
                return value
            alpha = max(alpha, value)
        return alpha

    def negamax(self, state: dict[str, Any], depth: int, alpha: int, beta: int, ply: int) -> int:
        self.tick()
        moves = legal_moves(state)
        if not moves:
            return -MATE + ply if in_check(state["board"], state["turn"]) else 0
        if depth == 0:
            return self.quiesce(state, alpha, beta, 4)
        best = -MATE * 2
        for move in _order(state, moves):
            value = -self.negamax(_child(state, move), depth - 1, -beta, -alpha, ply + 1)
            best = max(best, value)
            alpha = max(alpha, value)
            if alpha >= beta:
                break
        return best


class ChessBot(Bot):
    """Searches deeper and longer on higher levels."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        root = {
            "board": state["board"],
            "castling": state["castling"],
            "ep": state["ep"],
            "turn": state["turn"],
        }
        moves = legal_moves(root)
        search = _Search(time.monotonic() + TIME_LIMIT.get(level, 2.0))
        scored: list[tuple[float, ChessMove]] = [(0, move) for move in moves]
        ordered = _order(root, moves)
        for depth in range(1, DEPTH.get(level, 2) + 1):
            try:
                current = []
                for move in ordered:
                    value = -search.negamax(_child(root, move), depth - 1, -MATE * 2, MATE * 2, 1)
                    current.append((value, move))
            except _Timeout:
                break
            scored = current
            # Search the best moves first at the next depth.
            ordered = [move for _, move in sorted(current, key=lambda item: -item[0])]
        if level == EASY:
            scored = [(value + rng.randint(-EASY_NOISE, EASY_NOISE), move) for value, move in scored]
        move = pick_best(scored, rng)
        result: Move = {"from": square_name(move.src), "to": square_name(move.dst)}
        if move.promotion:
            result["promotion"] = move.promotion
        return result

    def accept_draw(self, state: State, seat: int, level: str) -> bool:
        """Accept when the computer is not ahead."""
        return _evaluate(state["board"], seat) <= 50


BOT = ChessBot()
