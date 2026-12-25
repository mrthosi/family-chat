"""Römi (rummy, the "51" kind) with French packs and without jokers.

Everyone holds 14 cards, the player who starts 15. A turn is: take a card
(the starter skips this), put down any melds, discard one card.

* melds: three or more cards of a suit in sequence, or three or four cards of
  a rank in different suits; an ace is low (A-2-3) or high (Q-K-A);
* the first time a player puts melds down they must be worth 51 or more
  together; from then on they may put down any meld and add to every meld on
  the table;
* the top of the discard pile may be taken only to put it down in that turn;
* who gets rid of the last card by discarding it wins the deal. The others
  get the value of their cards as penalty points, or 100 if they have not put
  down anything; both count double if the winner put everything down in one turn.

When the stock runs out the discard pile is shuffled into a new one. If that
runs out too, the deal ends without a winner and everyone counts their cards:
with one or two cards left and nothing to add to, nobody could ever finish. The
fewest penalty points after the chosen number of deals win the game.
"""

from __future__ import annotations

from collections import Counter
import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, int_field, next_in_order
from .french import SUITS, arrange, pack, shuffled

DEAL = 14
OPENING = 51
NOT_OPENED = 100
THREE_PACKS_FROM = 5  # players: two packs leave them a stock of 33 only
MIN_MELD = 3
MAX_LOG = 6

# What the player whose turn it is has to do.
DRAW = "draw"
PLAY = "play"


def rank_value(rank: str) -> int:
    """Return the points of a rank; an ace counts 11 (but 1 in A-2-3)."""
    if rank == "A":
        return 11
    return 10 if rank in "TJQK" else int(rank)


def hand_value(cards: list[str]) -> int:
    """Return the penalty points of the cards left in a hand."""
    return sum(rank_value(card[1]) for card in cards)


def as_meld(cards: list[str]) -> tuple[list[str], int] | None:
    """Return the cards of a meld in table order and its points (None: not a meld)."""
    if len(cards) < MIN_MELD or len(set(cards)) != len(cards):
        return None
    suits = {card[0] for card in cards}
    ranks = {card[1] for card in cards}
    if len(ranks) == 1:
        ordered = sorted(cards, key=lambda card: SUITS.index(card[0]))
        return ordered, hand_value(cards)
    if len(suits) != 1:
        return None
    for order in ("A23456789TJQK", "23456789TJQKA"):
        ordered = sorted(cards, key=lambda card: order.index(card[1]))
        if "".join(card[1] for card in ordered) in order:
            low_ace = ordered[0][1] == "A"
            return ordered, hand_value(cards) - (10 if low_ace else 0)
    return None


def _card_list(value: Any) -> list[str]:
    if not isinstance(value, list) or not value or not all(isinstance(card, str) for card in value):
        raise IllegalMove("invalid cards")
    return value


class Romi(GroupRules):
    """Rules of römi."""

    info = GameInfo(
        id="romi",
        min_players=2,
        max_players=6,
        kinds=("direct", "group", "wall"),
        lobby=True,
        options={"deals": (1, 3, 5)},
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        order = list(range(players))
        rng.shuffle(order)
        state: State = {
            "order": order,
            "deal": 0,
            "deals": options["deals"],
            "first": -1,  # index in the order of who started the deal
            "scores": [0] * players,
            "last": None,  # the result of the previous deal
            "log": [],
            "left": [],
            "result": None,
        }
        self._new_deal(state, rng)
        return state

    def _new_deal(self, state: State, rng: random.Random) -> None:
        players = len(state["scores"])
        state["deal"] += 1
        state["first"] = next_in_order(state["order"], state["first"], state["left"])
        state["turn"] = state["first"]
        stock = shuffled(pack(3 if players >= THREE_PACKS_FROM else 2), rng)
        state["hands"] = [
            [] if seat in state["left"] else [stock.pop() for _ in range(DEAL)] for seat in range(players)
        ]
        state["hands"][state["order"][state["turn"]]].append(stock.pop())
        state["stock"] = stock
        state["turned"] = False  # the discards have been made the stock once
        state["pile"] = []  # the discards, the last one on top
        state["melds"] = []  # {"seat": who put it down, "cards": [...]}
        state["opened"] = [False] * players
        state["phase"] = PLAY  # the starter has the extra card already
        state["drawn"] = None

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [state["order"][state["turn"]]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        if move.get("draw") is True:
            if state["phase"] != DRAW:
                raise IllegalMove("you have already drawn")
            self._draw(state, seat, rng)
            return
        self._play(state, seat, move, rng)

    def _draw(self, state: State, seat: int, rng: random.Random) -> None:
        """Take a card from the stock, turning the discards over if needed."""
        if not state["stock"]:
            if state["turned"] or len(state["pile"]) < 2:
                self._finish_deal(state, None, False, rng)
                return
            state["turned"] = True
            state["stock"] = shuffled(state["pile"][:-1], rng)
            state["pile"] = state["pile"][-1:]
        card = state["stock"].pop()
        state["hands"][seat].append(card)
        state["drawn"] = card
        state["phase"] = PLAY

    def _play(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        """Put down melds and discard: the whole rest of the turn in one move.

        ``take``: the turn starts with the top discard instead of a drawn card.
        """
        hand = state["hands"][seat]
        taken = None
        if move.get("take") is True:
            if state["phase"] != DRAW or not state["pile"]:
                raise IllegalMove("you cannot take the discard now")
            taken = state["pile"].pop()
            hand.append(taken)
        elif state["phase"] == DRAW:
            raise IllegalMove("draw a card first")

        used: list[str] = []
        points = 0
        new_melds = []
        for cards in self._items(move, "melds"):
            cards = _card_list(cards)
            meld = as_meld(cards)
            if meld is None:
                raise IllegalMove("that is not a valid meld")
            used += cards
            new_melds.append(meld[0])
            points += meld[1]
        first_time = not state["opened"][seat]
        if first_time and new_melds and points < OPENING:
            raise IllegalMove(f"the first melds must be worth at least {OPENING} points")
        additions = self._items(move, "adds")
        if first_time and additions and not new_melds:
            raise IllegalMove("put down your first melds before adding to others")
        added = 0
        for item in additions:
            if not isinstance(item, dict):
                raise IllegalMove("invalid adds")
            meld = state["melds"][int_field(item, "meld", 0, len(state["melds"]))]
            cards = _card_list(item.get("cards"))
            longer = as_meld([*meld["cards"], *cards])
            if longer is None:
                raise IllegalMove("those cards do not fit that meld")
            meld["cards"] = longer[0]
            used += cards
            added += len(cards)

        if Counter(used) - Counter(hand):
            raise IllegalMove("you do not have those cards")
        if taken is not None and taken not in used:
            raise IllegalMove("the discard may be taken only to put it down")
        for card in used:
            hand.remove(card)
        discard = move.get("discard")
        if not hand:
            raise IllegalMove("keep a card to discard")
        if not isinstance(discard, str) or discard not in hand:
            raise IllegalMove("discard one of your cards")
        hand.remove(discard)
        state["pile"].append(discard)
        state["melds"] += [{"seat": seat, "cards": cards} for cards in new_melds]
        if new_melds:
            state["opened"][seat] = True
        self._log(state, seat, "turn", card=discard, take=taken, melds=len(new_melds), adds=added)
        if hand:
            self._advance(state)
        else:
            self._finish_deal(state, seat, first_time, rng)

    @staticmethod
    def _items(move: Move, name: str) -> list[Any]:
        value = move.get(name, [])
        if not isinstance(value, list):
            raise IllegalMove(f"invalid {name}")
        return value

    @staticmethod
    def _log(state: State, seat: int, kind: str, **extra: Any) -> None:
        state["log"] = [*state["log"], {"seat": seat, "kind": kind, **extra}][-MAX_LOG:]

    @staticmethod
    def _advance(state: State) -> None:
        state["turn"] = next_in_order(state["order"], state["turn"], state["left"])
        state["phase"] = DRAW
        state["drawn"] = None

    def _finish_deal(self, state: State, winner: int | None, at_once: bool, rng: random.Random) -> None:
        """Count the cards left; ``at_once``: the winner put everything down in one turn."""
        results = []
        for seat in self.active_seats(state, state["order"]):
            penalty = 0
            if seat != winner:
                penalty = hand_value(state["hands"][seat]) if state["opened"][seat] else NOT_OPENED
                penalty *= 2 if at_once else 1
            state["scores"][seat] += penalty
            results.append({"seat": seat, "points": penalty, "opened": state["opened"][seat]})
        state["last"] = {"deal": state["deal"], "winner": winner, "at_once": at_once, "results": results}
        if state["deal"] >= state["deals"]:
            seats = self.active_seats(state, state["order"])
            self.finish_by_score(state, [-points for points in state["scores"]], seats, "penalty")
        else:
            self._new_deal(state, rng)
            state["log"] = []

    def _skip(self, state: State, rng: random.Random) -> None:
        """The absent player passes; whoever has drawn already gives that card up."""
        seat = state["order"][state["turn"]]
        if state["phase"] == PLAY:
            hand = state["hands"][seat]
            card = state["drawn"] or hand[-1]
            hand.remove(card)
            state["pile"].append(card)
        self._log(state, seat, "skipped")
        self._advance(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        players = self.active_seats(state, state["order"])
        if len(players) < 2:
            finish(state, players[0] if players else None, "resigned" if players else "abandoned")
            return
        # Under the stock: the others have not seen these cards.
        state["stock"] = [*state["hands"][seat], *state["stock"]]
        state["hands"][seat] = []
        if state["order"][state["turn"]] == seat:
            self._advance(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        secret = ("hands", "stock", "pile", "drawn")
        mine = seat is not None and seat in self.to_move(state)
        return {
            **{key: value for key, value in state.items() if key not in secret},
            "hand": [] if seat is None else arrange(state["hands"][seat]),
            "counts": [len(cards) for cards in state["hands"]],
            "stock": len(state["stock"]),
            "top": state["pile"][-1] if state["pile"] else None,
            "drawn": state["drawn"] if mine else None,
            "packs": 3 if len(state["scores"]) >= THREE_PACKS_FROM else 2,
            "opening": OPENING,
        }


RULES = Romi()
