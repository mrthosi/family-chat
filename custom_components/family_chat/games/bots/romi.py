"""Römi bot: finds the melds in its hand and discards what helps it least."""

from __future__ import annotations

from collections import Counter
from itertools import combinations
import random

from ..base import Move, State
from ..french import SUITS
from ..romi import MIN_MELD, OPENING, as_meld, hand_value
from . import EASY, HARD, MEDIUM, Bot, pick_best

LOW = "A23456789TJQK"
HIGH = "23456789TJQKA"
OVERLOOKS = 0.4  # how often the medium computer misses a useful discard
# The search for the best melds stops after this many steps; real hands need far fewer.
MAX_STEPS = 20000


def possible_melds(hand: list[str]) -> list[tuple[list[str], int]]:
    """Return every meld the cards of a hand can form, with its points."""
    held = set(hand)
    found: dict[tuple[str, ...], tuple[list[str], int]] = {}
    groups = []
    for rank in LOW:
        same = [suit + rank for suit in SUITS if suit + rank in held]
        for size in range(MIN_MELD, len(same) + 1):
            groups += [list(cards) for cards in combinations(same, size)]
    for suit in SUITS:
        for order in (LOW, HIGH):
            run: list[str] = []
            for rank in order:
                run = [*run, suit + rank] if suit + rank in held else []
                groups += [run[start:] for start in range(len(run) - MIN_MELD + 1)]
    for cards in groups:
        meld = as_meld(cards)
        if meld is not None:
            found[tuple(sorted(cards))] = meld
    return list(found.values())


def best_melds(hand: list[str], must: str | None = None) -> tuple[list[list[str]], int]:
    """Return the melds worth most that leave a card to discard, and their points.

    ``must``: a card that has to be in one of them.
    """
    melds = sorted(possible_melds(hand), key=lambda meld: -meld[1])
    best: tuple[list[list[str]], int] = ([], 0)
    steps = 0

    def search(start: int, left: Counter[str], chosen: list[list[str]], points: int, cards: int) -> None:
        nonlocal best, steps
        steps += 1
        if points > best[1] and (must is None or any(must in meld for meld in chosen)):
            best = (list(chosen), points)
        for index in range(start, len(melds)):
            if steps > MAX_STEPS:
                return
            meld, worth = melds[index]
            if cards + len(meld) >= len(hand) or any(not left[card] for card in meld):
                continue
            left.subtract(meld)
            search(index, left, [*chosen, meld], points + worth, cards + len(meld))
            left.update(meld)

    search(0, Counter(hand), [], 0, 0)
    return best


def additions(hand: list[str], table: list[dict]) -> tuple[list[dict], list[str]]:
    """Return the cards that can be added to the table (one is kept) and the rest."""
    rest = list(hand)
    melds = [list(meld["cards"]) for meld in table]
    adds = []
    again = True
    while again:
        again = False
        for card in sorted(rest, key=lambda card: -hand_value([card])):
            for index, meld in enumerate(melds):
                longer = as_meld([*meld, card]) if len(rest) > 1 else None
                if longer is not None:
                    melds[index] = longer[0]
                    rest.remove(card)
                    adds.append({"meld": index, "cards": [card]})
                    again = True
                    break
    return adds, rest


def fits(card: str, table: list[dict]) -> bool:
    """Return whether a card could be added to a meld on the table."""
    return any(as_meld([*meld["cards"], card]) is not None for meld in table)


def usefulness(card: str, hand: list[str]) -> float:
    """Return how well a card goes with the others of the hand."""
    others = set(hand) - {card}
    score = 0.0
    score += 2.0 * sum(suit + card[1] in others for suit in SUITS if suit != card[0])
    near = 0.0
    for order in (LOW, HIGH):
        at = order.index(card[1])
        here = 0.0
        for step, worth in ((-2, 1.0), (-1, 2.0), (1, 2.0), (2, 1.0)):
            if 0 <= at + step < len(order) and card[0] + order[at + step] in others:
                here += worth
        near = max(near, here)
    return score + near


def prospects(card: str, hand: list[str], state: State) -> float:
    """Return how many unseen cards would make a meld of the card and another one of the hand."""
    seen = Counter([*hand, *(c for meld in state["melds"] for c in meld["cards"])])
    if state["top"] is not None:
        seen[state["top"]] += 1

    def unseen(*wanted: str) -> int:
        return sum(max(0, state["packs"] - seen[c]) for c in wanted)

    others = set(hand) - {card}
    total = 0.0
    same = [suit + card[1] for suit in SUITS if suit != card[0]]
    for mate in same:
        if mate in others:
            total += unseen(*(c for c in same if c != mate))
    pairs = set()
    for order in (LOW, HIGH):
        at = order.index(card[1])
        for start in range(max(0, at - 2), min(at, len(order) - MIN_MELD) + 1):
            run = [card[0] + rank for rank in order[start : start + MIN_MELD]]
            missing = [c for c in run if c != card and c not in others]
            if len(missing) == 1:
                pairs.add((missing[0], tuple(run)))
    return total + sum(unseen(missing) for missing, _ in pairs)


class RomiBot(Bot):
    """Easy: never takes discards and throws any loose card. Medium: keeps the cards that go together.

    Hard: also takes every useful discard, counts the cards that can still
    come, collects high cards for the first melds, and does not discard what
    fits a meld on the table.
    """

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        if state["phase"] == "draw":
            top = state["top"]
            overlooked = level == EASY or (level == MEDIUM and rng.random() < OVERLOOKS)
            if top is not None and not overlooked:
                move = self._turn(state, seat, level, [*state["hand"], top], top, rng)
                if move is not None:
                    return {"take": True, **move}
            return {"draw": True}
        move = self._turn(state, seat, level, state["hand"], None, rng)
        assert move is not None  # only a taken card can make it impossible
        return move

    def _turn(
        self, state: State, seat: int, level: str, hand: list[str], must: str | None, rng: random.Random
    ) -> Move | None:
        """Return the melds and the discard, or None if ``must`` cannot be put down."""
        opened = state["opened"][seat]
        melds, points = best_melds(hand)
        addable = opened and must is not None and fits(must, state["melds"])
        if must is not None and not addable and not any(must in meld for meld in melds):
            melds, points = best_melds(hand, must)
        if not opened and points < OPENING:
            melds = []
        rest = list(hand)
        for meld in melds:
            for card in meld:
                rest.remove(card)
        adds: list[dict] = []
        if opened or melds:
            adds, rest = additions(rest, state["melds"])
        if must is not None and not any(must in cards for cards in [*melds, *[a["cards"] for a in adds]]):
            return None
        return {"melds": melds, "adds": adds, "discard": self._discard(state, seat, level, rest, rng)}

    @staticmethod
    def _discard(state: State, seat: int, level: str, rest: list[str], rng: random.Random) -> str:
        in_meld = {card for meld in best_melds([*rest, "??"])[0] for card in meld}
        loose = [card for card in rest if card not in in_meld] or rest
        if level == EASY:
            return rng.choice(loose)
        # High cards cost points at the end, but the first melds need them.
        hurry = 0.1
        if level == HARD:
            hurry = 0.3 if state["opened"][seat] else -0.2

        def keep(card: str) -> float:
            twice = rest.count(card) > 1
            use = prospects(card, rest, state) if level == HARD else usefulness(card, rest)
            score = (0.0 if twice else use) - hurry * hand_value([card])
            if level == HARD and len(rest) > 1 and fits(card, state["melds"]):
                score += 4
            return -score

        return pick_best([(keep(card), card) for card in loose], rng)


BOT = RomiBot()
