"""Zsírozás bot (one against one)."""

from __future__ import annotations

import copy
import random

from ..base import Move, State
from ..cards import pack
from ..zsir import FAT, RULES, discard, points
from . import EASY, HARD, Bot, pick_best

SAMPLES = 40


def simple_move(state: State, hand: list[str], allowed: list[str]) -> Move:
    """Return the move of a sensible beginner; ``state`` needs only the public part."""
    trick = state["trick"]
    if not trick:
        # Lead a rank held twice if there is one, but no fat and no seven.
        ranks = [card[1] for card in hand]
        return {"card": min(hand, key=lambda c: (c[1] == "7", c[1] in FAT, -ranks.count(c[1]), c))}
    worth = points([card for _, card in trick])
    rank = trick[0][1][1]
    if state["asking"]:
        same = [card for card in allowed if card[1] != "7"]
        if not worth:
            return {"stop": True}
        return {"card": same[0] if same else allowed[0]}
    same = [card for card in hand if card[1] == rank]
    if same and (worth or rank != "7"):
        return {"card": same[0]}
    sevens = [card for card in hand if card[1] == "7"]
    if sevens and worth:
        return {"card": sevens[0]}
    return {"card": discard(hand)}


class ZsirBot(Bot):
    """Easy: any card. Medium: simple rules. Hard: plays out the possible deals."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        cards: list[str] = state["playable"]
        moves: list[Move] = [{"card": card} for card in cards]
        if state["asking"]:
            moves.append({"stop": True})
        if level == EASY:
            return rng.choice(moves)
        if level != HARD or len(state["order"]) != 2:
            return simple_move(state, state["hand"], cards)
        if len(moves) == 1:
            return moves[0]
        totals = [0.0] * len(moves)
        for _ in range(SAMPLES):
            deal = self._deal(state, seat, rng)
            for index, move in enumerate(moves):
                totals[index] += self._play_out(deal, seat, move)
        return pick_best(list(zip(totals, moves, strict=True)), rng)

    @staticmethod
    def _deal(state: State, seat: int, rng: random.Random) -> State:
        """Return a full state that fits everything the seat has seen."""
        known = {*state["hand"], *state["played"], *(card for _, card in state["trick"])}
        unseen = [card for card in pack() if card not in known]
        rng.shuffle(unseen)
        hands: list[list[str]] = [[], []]
        hands[seat] = list(state["hand"])
        hands[1 - seat] = [unseen.pop() for _ in range(state["counts"][1 - seat])]
        return {**state, "hands": hands, "talon": unseen}

    @staticmethod
    def _play_out(deal: State, seat: int, move: Move) -> float:
        """Return how good the end is for the seat if it starts with ``move``."""
        state = copy.deepcopy(deal)
        RULES.play(state, seat, move)
        while state["result"] is None:
            mover = RULES.to_move(state)[0]
            allowed = RULES.allowed(state, mover)
            RULES.play(state, mover, simple_move(state, state["hands"][mover], allowed))
        team = RULES.team_of(state, seat)
        margin = state["scores"][team] - state["scores"][1 - team]
        return margin + (40 if state["result"]["winner"] == seat else -40)


BOT = ZsirBot()
