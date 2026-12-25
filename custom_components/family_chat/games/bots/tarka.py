"""Tarka bot: chooses a card to play and the colour to name."""

from __future__ import annotations

from collections import Counter
import copy
import random

from ..base import Move, State
from ..tarka import COLOURS, RULES, WILD, pack, playable
from . import EASY, HARD, Bot, pick_best

FORGETS = 0.3  # how often the easy computer forgets to call
SAMPLES = 30
MAX_TURNS = 100  # a played out deal that takes longer counts as even
HABIT = 0.02  # weight of the simple judgement next to the chance to win
FEW_CARDS = 2  # when the next player has this few, stop them


def with_colour(card: str, hand: list[str], rng: random.Random) -> Move:
    """Return the move that plays a card, naming the colour held most with a wild card."""
    move: Move = {"card": card, "call": True}
    if card[0] == WILD:
        colours = Counter(c[0] for c in hand if c[0] != WILD)
        move["colour"] = colours.most_common(1)[0][0] if colours else rng.choice(COLOURS)
    return move


def worth(state: State, hand: list[str], card: str) -> float:
    """Return how good a card looks at first sight; ``state`` needs only its public part."""
    order = state["order"]
    following = order[(state["turn"] + state["dir"]) % len(order)]
    hurry = state["counts"][following] <= FEW_CARDS
    if card[0] == WILD:
        return 4 if hurry and card == "wF" else -5
    # Cards that could follow this one, and the stopping cards in time.
    fitting = sum(c[0] == card[0] or c[1] == card[1] for c in hand) - 1
    return fitting + (5 if hurry and card[1] in "SRD" else 0)


def simple_move(state: State, hand: list[str], cards: list[str], rng: random.Random) -> Move:
    """Return the move of a sensible beginner."""
    if not cards:
        return {"pass": True} if state["drawn"] or state["out"] is not None else {"draw": True}
    return with_colour(pick_best([(worth(state, hand, card), card) for card in cards], rng), hand, rng)


class TarkaBot(Bot):
    """Easy: any card. Medium: keeps its colours together. Hard: plays out the possible deals."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        cards: list[str] = state["playable"]
        hand: list[str] = state["hand"]
        if level == EASY and cards:
            move = with_colour(rng.choice(cards), hand, rng)
            move["call"] = rng.random() >= FORGETS
            return move
        if level != HARD or len(cards) < 2 or len(state["order"]) != 2 or state["out"] is not None:
            return simple_move(state, hand, cards, rng)
        moves = [with_colour(card, hand, rng) for card in cards]
        totals = [HABIT * SAMPLES * worth(state, hand, card) for card in cards]
        for _ in range(SAMPLES):
            deal = self._deal(state, seat, rng)
            for index, move in enumerate(moves):
                totals[index] += self._play_out(deal, seat, move, rng)
        return pick_best(list(zip(totals, moves, strict=True)), rng)

    @staticmethod
    def _deal(state: State, seat: int, rng: random.Random) -> State:
        """Return a full state that fits what the seat can know, as a single deal."""
        unseen = list((Counter(pack()) - Counter([*state["hand"], *state["pile"], state["top"]])).elements())
        rng.shuffle(unseen)
        hands: list[list[str]] = [[], []]
        hands[seat] = list(state["hand"])
        hands[1 - seat] = [unseen.pop() for _ in range(state["counts"][1 - seat])]
        return {**state, "hands": hands, "talon": unseen, "target": 0, "log": [], "last": None}

    @staticmethod
    def _play_out(deal: State, seat: int, move: Move, rng: random.Random) -> float:
        """Return 1 if the seat wins after ``move``, 0 if it loses."""
        state = copy.deepcopy(deal)
        RULES.play(state, seat, move, rng)
        for _ in range(MAX_TURNS):
            if state["result"] is not None:
                break
            mover = RULES.to_move(state)[0]
            hand = state["hands"][mover]
            state["counts"] = [len(cards) for cards in state["hands"]]
            RULES.play(state, mover, simple_move(state, hand, playable(state, hand), rng), rng)
        winner = state["result"]["winner"] if state["result"] else None
        return 0.5 if winner is None else float(winner == seat)


BOT = TarkaBot()
