"""Makaó bot: chooses a card to play and the suit to ask for."""

from __future__ import annotations

from collections import Counter
import copy
import random

from ..base import Move, State
from ..cards import SUITS, pack
from ..makao import RULES, playable
from . import EASY, HARD, Bot, pick_best

FORGETS = 0.3  # how often the easy computer forgets to call makaó
SAMPLES = 40
MAX_TURNS = 80  # a played out game that takes longer counts as even


def simple_move(hand: list[str], cards: list[str], rng: random.Random) -> Move:
    """Return the move of a sensible beginner: keep the cards that go together."""
    if not cards:
        return {"draw": True}

    def follow(card: str) -> float:
        # Cards that could follow this one; an over is best kept for later.
        fitting = sum(c[0] == card[0] or c[1] == card[1] for c in hand) - 1
        return fitting - (3 if card[1] == "O" else 0)

    card = pick_best([(follow(card), card) for card in cards], rng)
    return with_suit(card, hand, rng)


def with_suit(card: str, hand: list[str], rng: random.Random) -> Move:
    """Return the move that plays a card, asking for the suit held most with an over."""
    move: Move = {"card": card, "call": True}
    if card[1] == "O":
        suits = Counter(c[0] for c in hand if c[1] != "O")
        move["suit"] = suits.most_common(1)[0][0] if suits else rng.choice(SUITS)
    return move


class MakaoBot(Bot):
    """Easy: any card. Medium: keeps its suits together. Hard: plays out the possible deals."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        cards: list[str] = state["playable"]
        hand: list[str] = state["hand"]
        if level == EASY and cards:
            move = with_suit(rng.choice(cards), hand, rng)
            move["call"] = rng.random() >= FORGETS
            return move
        if level != HARD or not cards or len(state["order"]) != 2:
            return simple_move(hand, cards, rng)
        moves = [with_suit(card, hand, rng) for card in cards]
        if not state["penalty"] and not state["ace"]:
            moves.append({"draw": True})
        if len(moves) == 1:
            return moves[0]
        totals = [0.0] * len(moves)
        for _ in range(SAMPLES):
            deal = self._deal(state, seat, rng)
            for index, move in enumerate(moves):
                totals[index] += self._play_out(deal, seat, move, rng)
        return pick_best(list(zip(totals, moves, strict=True)), rng)

    @staticmethod
    def _deal(state: State, seat: int, rng: random.Random) -> State:
        """Return a full state that fits what the seat can know."""
        known = {*state["hand"], *state["pile"], state["top"]}
        unseen = [card for card in pack() if card not in known]
        rng.shuffle(unseen)
        hands: list[list[str]] = [[], []]
        hands[seat] = list(state["hand"])
        hands[1 - seat] = [unseen.pop() for _ in range(state["counts"][1 - seat])]
        return {**state, "hands": hands, "talon": unseen}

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
            RULES.play(state, mover, simple_move(hand, playable(state, hand), rng), rng)
        winner = state["result"]["winner"] if state["result"] else None
        return 0.5 if winner is None else float(winner == seat)


BOT = MakaoBot()
