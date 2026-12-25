"""Huszonegy (twenty-one) with the Hungarian pack; the computer holds the bank.

Everyone plays against the bank, never against each other, so all players act
at the same time: bet, get two cards, then draw or stand. Once everybody is
done the bank draws and the bets are settled.

* values: ace 11, king 4, over 3, under 2, the others their number;
* two aces win at once; more than 21 loses at once;
* a player may stand from 15; the bank draws up to 16 and stands from 17;
* the higher hand wins, and a tie goes to the bank.

The players have chips only. The most chips after the chosen number of rounds
win the game.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, int_field
from .cards import pack, shuffled

VALUES = {"7": 7, "8": 8, "9": 9, "T": 10, "U": 2, "O": 3, "K": 4, "A": 11}
TARGET = 21
STAND_FROM = 15
BANK_STANDS_FROM = 17
CHIPS = 100
STEP = 5  # bets are multiples of this
# A hand ends at 32 points at most (21 and an ace) and a pack holds 216, so
# one pack always lasts for six hands: five players and the bank.
TWO_PACKS_FROM = 6  # players

# What a seat is doing in the round.
BET = "bet"
PLAY = "play"
STAND = "stand"
BUST = "bust"
ACES = "aces"
SAT_OUT = "sat_out"
BROKE = "broke"


def value(hand: list[str]) -> int:
    """Return the points of a hand."""
    return sum(VALUES[card[1]] for card in hand)


def two_aces(hand: list[str]) -> bool:
    """Return whether the hand is a pair of aces, which wins at once."""
    return len(hand) == 2 and all(card[1] == "A" for card in hand)


def beats_bank(phase: str, hand: list[str], bank: list[str]) -> bool:
    """Return whether a finished hand wins against the bank."""
    if phase == ACES:
        return True
    if phase != STAND or two_aces(bank):
        return False
    return value(bank) > TARGET or value(hand) > value(bank)


class Huszonegy(GroupRules):
    """Rules of twenty-one against the bank."""

    info = GameInfo(
        id="huszonegy",
        min_players=2,
        max_players=10,
        kinds=("direct", "group", "wall"),
        lobby=True,
        options={"laps": (5, 10, 15)},
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        state: State = {
            "round": 0,
            "rounds": options["laps"],
            "chips": [CHIPS] * players,
            "last": None,  # the settled previous round
            "left": [],
            "result": None,
        }
        self._new_round(state, rng)
        return state

    @staticmethod
    def _new_round(state: State, rng: random.Random) -> None:
        players = len(state["chips"])
        state["round"] += 1
        state["talon"] = shuffled(pack(2 if players >= TWO_PACKS_FROM else 1), rng)
        state["hands"] = [[] for _ in range(players)]
        state["bets"] = [0] * players
        state["phase"] = [BET if chips else BROKE for chips in state["chips"]]

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        seats = [seat for seat, phase in enumerate(state["phase"]) if phase in (BET, PLAY)]
        return self.active_seats(state, seats)

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        hand = state["hands"][seat]
        if state["phase"][seat] == BET:
            bet = int_field(move, "bet", STEP, state["chips"][seat] + 1)
            if bet % STEP:
                raise IllegalMove("invalid bet")
            state["bets"][seat] = bet
            hand += [state["talon"].pop(), state["talon"].pop()]
            state["phase"][seat] = PLAY
        elif move.get("draw") is True:
            hand.append(state["talon"].pop())
        elif move.get("stand") is True:
            if value(hand) < STAND_FROM:
                raise IllegalMove("too few points to stand")
            state["phase"][seat] = STAND
        else:
            raise IllegalMove("draw or stand")
        if two_aces(hand):
            state["phase"][seat] = ACES
        elif value(hand) > TARGET:
            state["phase"][seat] = BUST
        elif value(hand) == TARGET:
            state["phase"][seat] = STAND  # nothing left to decide
        self._settle_if_done(state, rng)

    def _settle_if_done(self, state: State, rng: random.Random) -> None:
        """Let the bank play and pay once nobody has to act any more."""
        if self.to_move(state):
            return
        playing = self.active_seats(state, [seat for seat, bet in enumerate(state["bets"]) if bet])
        bank: list[str] = []
        if any(state["phase"][seat] == STAND for seat in playing):
            bank = [state["talon"].pop(), state["talon"].pop()]
            while value(bank) < BANK_STANDS_FROM:
                bank.append(state["talon"].pop())
        results = []
        for seat in playing:
            hand, bet, phase = state["hands"][seat], state["bets"][seat], state["phase"][seat]
            change = bet if beats_bank(phase, hand, bank) else -bet
            state["chips"][seat] += change
            results.append(
                {"seat": seat, "hand": hand, "points": value(hand), "phase": phase, "change": change}
            )
        state["last"] = {
            "round": state["round"],
            "bank": bank,
            "points": value(bank),
            "aces": two_aces(bank),
            "results": results,
        }
        seats = self.active_seats(state, list(range(len(state["chips"]))))
        solvent = [seat for seat in seats if state["chips"][seat]]
        if not solvent:
            finish(state, None, "bank" if seats else "abandoned")
        elif state["round"] >= state["rounds"] or (len(solvent) == 1 and len(state["chips"]) > 1):
            # The last one with chips has already won.
            self.finish_by_score(state, state["chips"], seats)
        else:
            self._new_round(state, rng)

    def _skip(self, state: State, rng: random.Random) -> None:
        """Who has not bet sits the round out; who has cards stands on them."""
        for seat in self.to_move(state):
            state["phase"][seat] = SAT_OUT if state["phase"][seat] == BET else STAND
        self._settle_if_done(state, rng)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        players = self.active_seats(state, list(range(len(state["chips"]))))
        if len(players) < 2:
            finish(state, players[0] if players else None, "resigned" if players else "abandoned")
            return
        self._settle_if_done(state, rng)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        hidden = {key: item for key, item in state.items() if key not in ("hands", "talon")}
        hand = [] if seat is None else state["hands"][seat]
        return {
            **hidden,
            "hand": hand,
            "points": value(hand),
            "can_stand": value(hand) >= STAND_FROM,
            "stand_from": STAND_FROM,
            "step": STEP,
            "counts": [len(cards) for cards in state["hands"]],
        }


RULES = Huszonegy()
