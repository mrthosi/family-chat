"""Dice poker bot: chooses dice to keep and the box to fill."""

from __future__ import annotations

from collections import Counter
import random

from ..base import Move, State
from ..dice import BOXES, ROLLS, UPPER, allowed, score
from . import EASY, HARD, Bot

# What a box is usually worth: filling it with less is a loss, with more a gain.
TYPICAL = {
    "ones": 2,
    "twos": 5,
    "threes": 8,
    "fours": 11,
    "fives": 14,
    "sixes": 17,
    "three_kind": 17,
    "four_kind": 8,
    "full_house": 14,
    "small_straight": 18,
    "large_straight": 14,
    "five_kind": 10,
    "chance": 22,
}
SAMPLES = 60


def _worth(box: str, dice: list[int], sheet: dict[str, int]) -> float:
    points = score(box, dice, sheet)
    value = points - TYPICAL[box]
    if box in UPPER and points >= 3 * (UPPER.index(box) + 1):
        value += 6  # on the way to the upper bonus
    return value


def _best_box(dice: list[int], sheet: dict[str, int]) -> tuple[float, str]:
    return max((_worth(box, dice, sheet), box) for box in allowed(dice, sheet))


def _keep_most(dice: list[int]) -> list[bool]:
    counts = Counter(dice)
    face = max(counts, key=lambda f: (counts[f], f))
    return [d == face for d in dice]


def _keep_run(dice: list[int]) -> list[bool] | None:
    """Keep four or more different faces in a row, if there are."""
    faces = set(dice)
    for run in ((2, 3, 4, 5, 6), (1, 2, 3, 4, 5), (3, 4, 5, 6), (2, 3, 4, 5), (1, 2, 3, 4)):
        if set(run) <= faces:
            kept: list[bool] = []
            wanted = set(run)
            for d in dice:
                kept.append(d in wanted)
                wanted.discard(d)
            return kept
    return None


class DiceBot(Bot):
    """Easy: keeps the most common face. Medium: also straights. Hard: simulates rolls."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        if state["rolls"] == 0:
            return {"roll": True, "held": [False] * 5}
        sheet = state["sheets"][seat]
        open_boxes = [box for box in BOXES if box not in sheet]
        dice: list[int] = state["dice"]
        left = ROLLS - state["rolls"]
        if level == EASY:
            if left and len(set(dice)) > 1:
                return {"roll": True, "held": _keep_most(dice)}
            return {"box": max(allowed(dice, sheet), key=lambda box: score(box, dice, sheet))}
        now, box = _best_box(dice, sheet)
        if left:
            if level == HARD:
                held, expected = self._best_hold(dice, sheet, rng)
                if expected > now + 0.5:
                    return {"roll": True, "held": held}
            elif now < 10:
                straights = {"small_straight", "large_straight"} & set(open_boxes)
                run = _keep_run(dice) if straights else None
                return {"roll": True, "held": run or _keep_most(dice)}
        return {"box": box}

    @staticmethod
    def _best_hold(dice: list[int], sheet: dict[str, int], rng: random.Random) -> tuple[list[bool], float]:
        """Return the dice to keep with the best average outcome of one more roll."""
        best: tuple[float, list[bool]] = (-1e9, [True] * 5)
        seen: set[tuple[int, ...]] = set()
        for mask in range(31):  # 31 = keep all: that is not a roll
            held = [bool(mask >> i & 1) for i in range(5)]
            kept = tuple(sorted(d for d, h in zip(dice, held, strict=True) if h))
            if kept in seen:
                continue
            seen.add(kept)
            total = 0.0
            for _ in range(SAMPLES):
                rolled = [d if h else rng.randint(1, 6) for d, h in zip(dice, held, strict=True)]
                total += _best_box(rolled, sheet)[0]
            average = total / SAMPLES
            if average > best[0]:
                best = (average, held)
        return best[1], best[0]


BOT = DiceBot()
