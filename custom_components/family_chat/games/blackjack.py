"""Black jack with French cards; the computer holds the bank.

As in twenty-one, everyone plays against the bank and all players act at the
same time. Six packs, shuffled again for every round.

* the ace is 1 or 11, court cards are 10;
* one card of the bank is open; a player sees it once they have bet, so
  betting late gives no advantage;
* a black jack (ace and ten-value card dealt) beats any other 21 and pays
  3 to 2, rounded up to whole chips of 5;
* a player may double on the first two cards (one more card, twice the bet)
  and split two cards of the same value once; split aces get one card each,
  and 21 after a split is no black jack;
* the bank draws up to 16 and stands on every 17; a tie gives the bet back;
* a black jack of the bank only takes the original bet, not what was added by
  doubling or splitting.

The players have chips only. The most chips after the chosen number of rounds
win the game.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, int_field
from .french import pack, shuffled

TARGET = 21
BANK_STANDS_FROM = 17
CHIPS = 100
STEP = 5  # bets are multiples of this
# A finished hand is at most 30 points with aces as 1, and a pack holds 340:
# six packs last for far more than ten players with split hands.
PACKS = 6

# What a seat is doing in the round.
BET = "bet"
PLAY = "play"
DONE = "done"
SAT_OUT = "sat_out"
BROKE = "broke"

# How far a hand is (PLAY as above), and how it ended.
STAND = "stand"
BUST = "bust"
BLACKJACK = "blackjack"
WIN = "win"
PUSH = "push"
LOSE = "lose"


def card_value(card: str) -> int:
    """Return the points of a card, the ace as 1."""
    rank = card[1]
    if rank == "A":
        return 1
    return 10 if rank in "TJQK" else int(rank)


def count(cards: list[str]) -> tuple[int, bool]:
    """Return the best points of the cards and whether an ace counts as 11."""
    points = sum(card_value(card) for card in cards)
    if points <= TARGET - 10 and any(card[1] == "A" for card in cards):
        return points + 10, True
    return points, False


def value(cards: list[str]) -> int:
    """Return the best points of the cards."""
    return count(cards)[0]


def natural(cards: list[str]) -> bool:
    """Return whether two dealt cards make a black jack."""
    return len(cards) == 2 and value(cards) == TARGET


def settle_hand(hand: dict[str, Any], bank: list[str]) -> tuple[str, int]:
    """Return how a finished hand ended and the chips won or lost."""
    bet = hand["bet"]
    if hand["phase"] == BUST:
        return BUST, -bet
    if hand["phase"] == BLACKJACK:
        if natural(bank):
            return PUSH, 0
        return BLACKJACK, -(-bet * 3 // (2 * STEP)) * STEP  # rounded up
    points, bank_points = value(hand["cards"]), value(bank)
    if natural(bank) or points < bank_points <= TARGET:
        return LOSE, -bet
    if points == bank_points:
        return PUSH, 0
    return WIN, bet


class Blackjack(GroupRules):
    """Rules of black jack against the bank."""

    info = GameInfo(
        id="blackjack",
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
        state["round"] += 1
        talon = shuffled(pack(PACKS), rng)
        state["bank"] = [talon.pop(), talon.pop()]  # the first one is open
        state["talon"] = talon
        state["bets"] = [0] * len(state["chips"])  # the original bets
        state["hands"] = [[] for _ in state["chips"]]
        state["phase"] = [BET if chips else BROKE for chips in state["chips"]]

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        seats = [seat for seat, phase in enumerate(state["phase"]) if phase in (BET, PLAY)]
        return self.active_seats(state, seats)

    @staticmethod
    def _current(state: State, seat: int) -> int | None:
        """Return the index of the hand the seat is playing now."""
        for index, hand in enumerate(state["hands"][seat]):
            if hand["phase"] == PLAY:
                return index
        return None

    def _can_double(self, state: State, seat: int) -> bool:
        """Return whether the current hand may be doubled."""
        index = self._current(state, seat)
        if index is None:
            return False
        hands = state["hands"][seat]
        free = state["chips"][seat] - sum(hand["bet"] for hand in hands)
        return len(hands[index]["cards"]) == 2 and free >= hands[index]["bet"]

    def _can_split(self, state: State, seat: int) -> bool:
        """Return whether the hand is a pair that may be split."""
        hands = state["hands"][seat]
        if len(hands) != 1 or not self._can_double(state, seat):
            return False
        first, second = hands[0]["cards"]
        return card_value(first) == card_value(second)

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        talon = state["talon"]
        hands = state["hands"][seat]
        if state["phase"][seat] == BET:
            bet = int_field(move, "bet", STEP, state["chips"][seat] + 1)
            if bet % STEP:
                raise IllegalMove("invalid bet")
            state["bets"][seat] = bet
            cards = [talon.pop(), talon.pop()]
            hands.append({"cards": cards, "bet": bet, "phase": BLACKJACK if natural(cards) else PLAY})
        else:
            index = self._current(state, seat)
            assert index is not None  # the seat is in PLAY
            hand = hands[index]
            if move.get("draw") is True:
                hand["cards"].append(talon.pop())
            elif move.get("stand") is True:
                hand["phase"] = STAND
            elif move.get("double") is True:
                if not self._can_double(state, seat):
                    raise IllegalMove("cannot double")
                hand["bet"] *= 2
                hand["cards"].append(talon.pop())
                hand["phase"] = STAND
            elif move.get("split") is True:
                if not self._can_split(state, seat):
                    raise IllegalMove("cannot split")
                aces = hand["cards"][0][1] == "A"
                state["hands"][seat] = hands = [
                    {
                        "cards": [card, talon.pop()],
                        "bet": hand["bet"],
                        "phase": STAND if aces else PLAY,
                    }
                    for card in hand["cards"]
                ]
            else:
                raise IllegalMove("draw, stand, double or split")
        for hand in hands:
            if value(hand["cards"]) > TARGET:
                hand["phase"] = BUST
            elif value(hand["cards"]) == TARGET and hand["phase"] == PLAY:
                hand["phase"] = STAND  # nothing left to decide
        state["phase"][seat] = DONE if self._current(state, seat) is None else PLAY
        self._settle_if_done(state, rng)

    def _settle_if_done(self, state: State, rng: random.Random) -> None:
        """Let the bank play and pay once nobody has to act any more."""
        if self.to_move(state):
            return
        playing = self.active_seats(state, [seat for seat, bet in enumerate(state["bets"]) if bet])
        bank = state["bank"]
        if any(hand["phase"] == STAND for seat in playing for hand in state["hands"][seat]):
            while value(bank) < BANK_STANDS_FROM:
                bank.append(state["talon"].pop())
        results = []
        for seat in playing:
            hands = []
            change = 0
            for hand in state["hands"][seat]:
                ended, won = settle_hand(hand, bank)
                change += won
                hands.append({"cards": hand["cards"], "points": value(hand["cards"]), "ended": ended})
            if natural(bank):
                change = max(change, -state["bets"][seat])
            state["chips"][seat] += change
            results.append({"seat": seat, "hands": hands, "change": change})
        state["last"] = {
            "round": state["round"],
            "bank": bank,
            "points": value(bank),
            "blackjack": natural(bank),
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
            if state["phase"][seat] == BET:
                state["phase"][seat] = SAT_OUT
                continue
            state["phase"][seat] = DONE
            for hand in state["hands"][seat]:
                if hand["phase"] == PLAY:
                    hand["phase"] = STAND
        self._settle_if_done(state, rng)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        players = self.active_seats(state, list(range(len(state["chips"]))))
        if len(players) < 2:
            finish(state, players[0] if players else None, "resigned" if players else "abandoned")
            return
        self._settle_if_done(state, rng)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        hidden = {key: item for key, item in state.items() if key not in ("hands", "talon", "bank")}
        hands = []
        for hand in [] if seat is None else state["hands"][seat]:
            points, soft = count(hand["cards"])
            hands.append({**hand, "points": points, "soft": soft})
        return {
            **hidden,
            # Only for those who have bet; the other card stays secret.
            "open": state["bank"][0] if hands else None,
            "hands": hands,
            "current": None if seat is None else self._current(state, seat),
            "can_double": seat is not None and self._can_double(state, seat),
            "can_split": seat is not None and self._can_split(state, seat),
            "step": STEP,
            "counts": [sum(len(hand["cards"]) for hand in held) for held in state["hands"]],
        }


RULES = Blackjack()
