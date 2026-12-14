"""Rock, paper, scissors bot.

The computer chooses without seeing the opponent's pick of the round. Pure
chance cannot be beaten, but people are not random: the higher levels look
for habits in the earlier rounds.
"""

from __future__ import annotations

from collections import Counter
import itertools
import random

from ..base import Move, State
from ..rps import BEATS, CHOICES
from . import EASY, HARD, Bot

# The choice that beats each choice.
COUNTER = {loser: winner for winner, loser in BEATS.items()}


class RockPaperScissorsBot(Bot):
    """Easy: random. Medium: counters the favourite pick. Hard: follows sequences."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        theirs = [round_[1 - seat] for round_ in state["history"]]
        if level == EASY or not theirs:
            return {"choice": rng.choice(CHOICES)}
        guess = None
        if level == HARD and len(theirs) >= 2:
            # What did they pick after their latest pick before?
            after = Counter(b for a, b in itertools.pairwise(theirs) if a == theirs[-1])
            if after:
                guess = after.most_common(1)[0][0]
        if guess is None:
            guess = Counter(theirs).most_common(1)[0][0]
        trust = 0.8 if level == HARD else 0.6
        if rng.random() < trust:
            return {"choice": COUNTER[guess]}
        return {"choice": rng.choice(CHOICES)}


BOT = RockPaperScissorsBot()
