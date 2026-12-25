"""Texas Hold'em poker (no limit) with one French pack.

The players play against each other with chips only:

* everyone gets two cards; three, one and one more open cards follow, with a
  round of betting before the first and after each of them;
* the two seats after the dealer post the blinds (with two players the dealer
  posts the small one); they double after every ``BLINDS_UP`` deals;
* a raise is at least as big as the previous one, unless it is all in; an
  all-in raise smaller than that does not let those who have already acted
  raise again;
* who is all in can only win as much from each player as they put in (side
  pots), and what nobody has matched goes back;
* at the showdown every hand still in play is shown, and the best five of the
  seven cards win. If everyone else folds, the cards stay secret.

The most chips after the chosen number of deals win, or whoever has them all.
"""

from __future__ import annotations

from collections import Counter
from itertools import combinations
import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, int_field
from .french import pack, shuffled

CHIPS = 1000
STEP = 10  # every bet and pot is a multiple of this
BIG_BLIND = 20
BLINDS_UP = 5
LAST_STREET = 3
BOARD_CARDS = (0, 3, 4, 5)  # open cards on each street

ORDER = "23456789TJQKA"
VALUES = {rank: number for number, rank in enumerate(ORDER, 2)}

# Hand categories, weakest first; the index is the first item of a strength.
CATEGORIES = (
    "high",
    "pair",
    "two_pair",
    "three",
    "straight",
    "flush",
    "full",
    "four",
    "straight_flush",
    "royal",
)

# What a seat did last in the betting round.
FOLD = "fold"
CHECK = "check"
CALL = "call"
RAISE = "raise"
SMALL = "small"
BIG = "big"


def _straight(values: set[int]) -> int:
    """Return the top card of the best straight among the values, 0 if none."""
    for top in range(14, 5, -1):
        if all(value in values for value in range(top - 4, top + 1)):
            return top
    return 5 if {14, 2, 3, 4, 5} <= values else 0  # the ace may be low


def strength(cards: list[str]) -> tuple[int, ...]:
    """Return how strong the best five of the cards are; compare as tuples."""
    values = [VALUES[card[1]] for card in cards]
    suit, suited = Counter(card[0] for card in cards).most_common(1)[0]
    if suited >= 5:
        flush = {VALUES[card[1]] for card in cards if card[0] == suit}
        if top := _straight(flush):
            return (9 if top == 14 else 8, top)
    counts = Counter(values)
    groups = sorted(counts, key=lambda value: (counts[value], value), reverse=True)
    most = counts[groups[0]]
    second = counts[groups[1]] if len(groups) > 1 else 0
    if most == 4:
        return (7, groups[0], *sorted(groups[1:], reverse=True)[:1])
    if most == 3 and second >= 2:
        return (6, groups[0], groups[1])
    if suited >= 5:
        return (5, *sorted(flush, reverse=True)[:5])
    if top := _straight(set(values)):
        return (4, top)
    if most == 3:
        return (3, *groups[:3])
    if most == 2 and second == 2:
        return (2, *groups[:2], *sorted(groups[2:], reverse=True)[:1])
    if most == 2:
        return (1, *groups[:4])
    return (0, *groups[:5])


def best_five(cards: list[str]) -> list[str]:
    """Return the five cards that make the best hand."""
    return list(max(combinations(cards, 5), key=lambda five: strength(list(five))))


class Holdem(GroupRules):
    """Rules of no-limit Texas Hold'em."""

    info = GameInfo(
        id="holdem",
        min_players=2,
        max_players=10,
        kinds=("direct", "group", "wall"),
        lobby=True,
        # 0: until one player has every chip.
        options={"deals": (10, 20, 0)},
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        state: State = {
            "deal": 0,
            "deals": options["deals"],
            "chips": [CHIPS] * players,
            "button": rng.randrange(players),
            "last": None,  # the previous deal and how it ended
            "left": [],
            "result": None,
        }
        self._new_deal(state, rng)
        return state

    # -- a deal --------------------------------------------------------------

    def _new_deal(self, state: State, rng: random.Random) -> None:
        count = len(state["chips"])
        seats = [seat for seat in self.active_seats(state, list(range(count))) if state["chips"][seat]]

        def after(seat: int) -> int:
            return min(seats, key=lambda other: (other - seat - 1) % count)

        if state["deal"]:
            state["button"] = after(state["button"])
        state["deal"] += 1
        big = BIG_BLIND * 2 ** ((state["deal"] - 1) // BLINDS_UP)
        deck = shuffled(pack(), rng)
        state.update(
            blind=big,
            deck=deck,
            board=[],
            street=0,
            hands=[[deck.pop(), deck.pop()] if seat in seats else [] for seat in range(count)],
            folded=[],
            acted=[],  # had their turn on this street
            bets=[0] * count,  # on this street
            put=[0] * count,  # in the whole deal
            did=[None] * count,
            min_raise=big,
        )
        small_seat = state["button"] if len(seats) == 2 else after(state["button"])
        big_seat = after(small_seat)
        self._put(state, small_seat, big // 2)
        self._put(state, big_seat, big)
        state["did"][small_seat] = SMALL
        state["did"][big_seat] = BIG
        self._advance(state, big_seat, rng)

    @staticmethod
    def _put(state: State, seat: int, chips: int) -> None:
        """Move chips of a seat to the pot, as many as it has."""
        chips = min(chips, state["chips"][seat])
        state["chips"][seat] -= chips
        state["bets"][seat] += chips
        state["put"][seat] += chips

    @staticmethod
    def _live(state: State) -> list[int]:
        """Return the seats that can still win the deal."""
        return [seat for seat, hand in enumerate(state["hands"]) if hand and seat not in state["folded"]]

    def _rivals(self, state: State, seat: int) -> bool:
        """Return whether anyone else in the deal still has chips to bet."""
        return any(other != seat and state["chips"][other] for other in self._live(state))

    def _target(self, state: State, seat: int) -> int:
        """Return the bet the seat has to match on this street."""
        target = max(state["bets"][other] for other in self._live(state))
        if state["street"] == 0 and self._rivals(state, seat):
            target = max(target, state["blind"])  # also if the big blind was short of chips
        return target

    def _to_call(self, state: State, seat: int) -> int:
        return self._target(state, seat) - state["bets"][seat]

    def _can_raise(self, state: State, seat: int) -> bool:
        missing = self._to_call(state, seat)
        return (
            self._rivals(state, seat)
            and state["chips"][seat] > missing
            and (seat not in state["acted"] or missing >= state["min_raise"])
        )

    def _raise_range(self, state: State, seat: int) -> tuple[int, int]:
        """Return the lowest and the highest bet the seat may raise to."""
        top = state["bets"][seat] + state["chips"][seat]
        return min(self._target(state, seat) + state["min_raise"], top), top

    def _advance(self, state: State, after: int, rng: random.Random) -> None:
        """Find who acts next after a seat; deal cards and finish the deal as needed."""
        count = len(state["chips"])
        while True:
            live = self._live(state)
            if len(live) < 2:
                break
            pending = [
                seat
                for seat in live
                if state["chips"][seat]
                and (
                    self._to_call(state, seat) > 0
                    or (seat not in state["acted"] and self._rivals(state, seat))
                )
            ]
            if pending:
                state["current"] = min(pending, key=lambda seat: (seat - after - 1) % count)
                return
            if state["street"] == LAST_STREET:
                break
            state["street"] += 1
            while len(state["board"]) < BOARD_CARDS[state["street"]]:
                state["board"].append(state["deck"].pop())
            state["bets"] = [0] * count
            state["acted"] = []
            state["did"] = [None] * count
            state["min_raise"] = state["blind"]
            after = state["button"]
        self._settle(state, rng)

    def _pots(self, state: State) -> list[tuple[int, list[int]]]:
        """Return the main pot and the side pots with the seats that can win them."""
        live = self._live(state)
        put = state["put"]
        pots: list[tuple[int, list[int]]] = []
        below = 0
        levels = sorted({put[seat] for seat in live})
        for level in levels:
            # Whoever quit may have put in more than anyone left: it goes to the last pot.
            top = max(put) if level == levels[-1] else level
            amount = sum(min(chips, top) - min(chips, below) for chips in put)
            pots.append((amount, [seat for seat in live if put[seat] >= level]))
            below = level
        return pots

    def _settle(self, state: State, rng: random.Random) -> None:
        """Pay the pots, then start the next deal or finish the game."""
        live = self._live(state)
        put = state["put"]
        count = len(put)
        # What nobody has matched goes back.
        top = max(live, key=lambda seat: put[seat])
        spare = put[top] - max(chips for seat, chips in enumerate(put) if seat != top)
        if spare > 0:
            put[top] -= spare
            state["chips"][top] += spare
        shown = len(live) > 1
        power = {seat: strength(state["hands"][seat] + state["board"]) for seat in live} if shown else {}
        won = [0] * count
        for amount, seats in self._pots(state):
            best = max((power[seat] for seat in seats), default=None) if shown else None
            winners = [seat for seat in seats if not shown or power[seat] == best]
            # Chips that cannot be shared go to the first winner after the dealer.
            winners.sort(key=lambda seat: (seat - state["button"] - 1) % count)
            share, rest = divmod(amount // STEP, len(winners))
            for index, seat in enumerate(winners):
                won[seat] += (share + (index < rest)) * STEP
        results = []
        for seat, hand in enumerate(state["hands"]):
            if not hand:
                continue
            state["chips"][seat] += won[seat]
            show = shown and seat in live
            results.append(
                {
                    "seat": seat,
                    "hand": hand if show else None,
                    "rank": CATEGORIES[power[seat][0]] if show else None,
                    "best": best_five(hand + state["board"]) if show else None,
                    "won": won[seat],
                    "change": won[seat] - put[seat],
                }
            )
        state["last"] = {
            "deal": state["deal"],
            "board": state["board"],
            "pot": sum(put),
            "results": results,
        }
        seats = self.active_seats(state, list(range(count)))
        solvent = [seat for seat in seats if state["chips"][seat]]
        if len(solvent) == 1:
            finish(state, solvent[0], "chips")
        elif state["deals"] and state["deal"] >= state["deals"]:
            self.finish_by_score(state, state["chips"], seats)
        else:
            self._new_deal(state, rng)

    # -- moves ---------------------------------------------------------------

    def to_move(self, state: State) -> list[int]:
        return [] if state["result"] else [state["current"]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        missing = self._to_call(state, seat)
        if move.get("fold") is True:
            state["folded"].append(seat)
            state["did"][seat] = FOLD
        elif move.get("call") is True:  # also a check, if there is nothing to call
            self._put(state, seat, missing)
            state["did"][seat] = CALL if missing else CHECK
        elif "raise" in move:
            if not self._can_raise(state, seat):
                raise IllegalMove("cannot raise")
            low, top = self._raise_range(state, seat)
            bet = int_field(move, "raise", low, top + 1)
            if bet % STEP:
                raise IllegalMove("invalid raise")
            more = bet - self._target(state, seat)
            state["min_raise"] = max(state["min_raise"], more)
            self._put(state, seat, bet - state["bets"][seat])
            state["did"][seat] = RAISE
        else:
            raise IllegalMove("fold, call or raise")
        if seat not in state["acted"]:
            state["acted"].append(seat)
        self._advance(state, seat, rng)

    def _skip(self, state: State, rng: random.Random) -> None:
        """Check for the absent player if that is free, otherwise fold."""
        seat = state["current"]
        self._apply(state, seat, {"fold": True} if self._to_call(state, seat) else {"call": True}, rng)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        players = self.active_seats(state, list(range(len(state["chips"]))))
        if len(players) < 2:
            finish(state, players[0] if players else None, "resigned" if players else "abandoned")
            return
        if seat in self._live(state):
            state["folded"].append(seat)
            state["did"][seat] = FOLD
            # Whoever was to act still is, if there is anything left to decide.
            self._advance(state, state["current"] - 1, rng)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        hidden = {key: item for key, item in state.items() if key not in ("hands", "deck")}
        hand = [] if seat is None else state["hands"][seat]
        view = {
            **hidden,
            "hand": hand,
            # What the own cards are worth now, as a help.
            "rank": CATEGORIES[strength(hand + state["board"])[0]] if hand else None,
            "in_deal": [bool(held) for held in state["hands"]],
            "pot": sum(state["put"]),
            "step": STEP,
            "to_call": 0,
            "can_raise": False,
        }
        if seat is not None and seat in self.to_move(state):
            view["to_call"] = min(self._to_call(state, seat), state["chips"][seat])
            view["can_raise"] = self._can_raise(state, seat)
            view["raise_from"], view["raise_to"] = self._raise_range(state, seat)
        return view


RULES = Holdem()
