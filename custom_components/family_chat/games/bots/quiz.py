"""Quiz bot: knows the right answer with a chance that depends on the level."""

from __future__ import annotations

import random

from ..base import Move, State
from . import EASY, HARD, Bot

KNOWS = {EASY: 0.4, "medium": 0.6, HARD: 0.8}


class QuizBot(Bot):
    """Answers the current question."""

    # It needs the right answer to simulate knowing it; it never shows it.
    sees_secrets = True

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        question = state["questions"][state["index"]]
        if rng.random() < KNOWS.get(level, 0.6):
            return {"answer": question["correct"]}
        return {"answer": rng.randrange(len(question["answers"]))}


BOT = QuizBot()
