"""Hold'em bot: estimates its chance to win by dealing the unseen cards at random."""

from __future__ import annotations

import random

from ..base import Move, State
from ..french import pack
from ..holdem import BOARD_CARDS, LAST_STREET, VALUES, strength
from . import EASY, HARD, Bot

SAMPLES = 250
# How far off the estimate may be, and how often the computer bluffs.
NOISE = {EASY: 0.18, "medium": 0.07, HARD: 0.0}
BLUFFS = {EASY: 0.03, "medium": 0.06, HARD: 0.1}


def promise(hand: list[str]) -> float:
    """Return a rough worth of two cards before the flop."""
    low, high = sorted(VALUES[card[1]] for card in hand)
    if low == high:
        return 20 + 2 * high
    return high + low / 2 + 2 * (hand[0][0] == hand[1][0]) - min(high - low, 5)


def chance(hand: list[str], board: list[str], rivals: int, picky: float, rng: random.Random) -> float:
    """Return the estimated share of the pot the hand wins.

    ``picky`` (0..1): how likely it is that a rival plays the better one of
    two random hands, which stands for what their bets tell about their cards.
    """
    known = set(hand + board)
    unseen = [card for card in pack() if card not in known]
    total = 0.0
    missing = BOARD_CARDS[LAST_STREET] - len(board)
    for _ in range(SAMPLES):
        cards = rng.sample(unseen, missing + 4 * rivals)
        full = board + cards[:missing]
        own = strength(hand + full)
        ties = 1
        for index in range(rivals):
            start = missing + 4 * index
            rival, other = cards[start : start + 2], cards[start + 2 : start + 4]
            if rng.random() < picky:
                if board:
                    rival = max(rival, other, key=lambda two: strength(two + board))
                else:
                    rival = max(rival, other, key=promise)
            theirs = strength(rival + full)
            if theirs > own:
                ties = 0
                break
            ties += theirs == own
        if ties:
            total += 1 / ties
    return total / SAMPLES


class HoldemBot(Bot):
    """Compares its chance to win with the price of staying in."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        rivals = sum(
            1
            for other, held in enumerate(state["in_deal"])
            if held and other != seat and other not in state["folded"]
        )
        pot, to_call = state["pot"], state["to_call"]
        price = to_call / (pot + to_call)
        # A big bet usually means good cards; only the hard computer reads that.
        picky = min(1.0, 2.5 * price) if level == HARD and to_call > state["blind"] // 2 else 0.0
        odds = chance(state["hand"], state["board"], rivals, picky, rng)
        odds += rng.uniform(-NOISE[level], NOISE[level])
        fair = 1 / (rivals + 1)
        if state["can_raise"]:
            strong = odds > fair + (1 - fair) * (0.5 if to_call else 0.22)
            if level == EASY:
                strong = strong and rng.random() < 0.4
            bluff = not to_call and rng.random() < BLUFFS[level]
            if strong or bluff:
                return {"raise": self._size(state, seat, odds, level, rng)}
        # The easy computer is too curious and pays too much.
        margin = {EASY: -0.12, HARD: 0.02}.get(level, 0.0)
        if not to_call or odds >= price + margin:
            return {"call": True}
        return {"fold": True}

    @staticmethod
    def _size(state: State, seat: int, odds: float, level: str, rng: random.Random) -> int:
        """Return the bet to raise to."""
        low, top = state["raise_from"], state["raise_to"]
        if level == EASY:
            return low
        part = rng.uniform(0.45, 0.8) + (0.3 if odds > 0.85 else 0.0)
        after_call = state["pot"] + state["to_call"]
        bet = state["bets"][seat] + state["to_call"] + part * after_call
        bet = round(bet / state["step"]) * state["step"]
        # With most of the chips in the middle there is no reason to keep the rest.
        if bet - state["bets"][seat] > 0.7 * state["chips"][seat] and odds > 0.6:
            return top
        return max(low, min(bet, top))


BOT = HoldemBot()
