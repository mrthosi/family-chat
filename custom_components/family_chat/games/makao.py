"""Makaó: get rid of your cards first (Hungarian pack).

A card must match the suit or the rank of the top card. Three ranks are special:

* seven: the next player draws two cards, or answers with a seven, which
  passes on two more;
* ace: the next player misses a turn, or answers with an ace;
* over: goes on any card (but is no answer to a seven or an ace) and names
  the suit to follow.

Who cannot or does not want to play draws one card, which ends the turn.
Playing the last but one card takes a "makaó" call; forgetting it costs five
cards. The first player without cards wins.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, next_in_order
from .cards import SUITS, arrange, pack, shuffled

DEAL = 5
SEVEN_CARDS = 2
FORGOT_CARDS = 5
TWO_PACKS_FROM = 5  # players
MAX_LOG = 6
SPECIAL = "7AO"


def playable(state: dict[str, Any], hand: list[str]) -> list[str]:
    """Return the cards of a hand that may be played now."""
    top = state["top"]
    if state["ace"]:
        return [card for card in hand if card[1] == "A"]
    if state["penalty"]:
        return [card for card in hand if card[1] == "7"]
    return [card for card in hand if card[0] == state["suit"] or card[1] in (top[1], "O")]


class Makao(GroupRules):
    """Rules of makaó."""

    info = GameInfo(id="makao", min_players=2, max_players=6, kinds=("direct", "group", "wall"), lobby=True)

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        order = list(range(players))
        rng.shuffle(order)
        talon = shuffled(pack(2 if players >= TWO_PACKS_FROM else 1), rng)
        hands = [[talon.pop() for _ in range(DEAL)] for _ in range(players)]
        # The game does not open with a special card.
        first = next(index for index, card in enumerate(talon) if card[1] not in SPECIAL)
        top = talon.pop(first)
        return {
            "order": order,
            "turn": 0,
            "hands": hands,
            "talon": talon,
            "pile": [],  # played cards under the top one
            "top": top,
            "suit": top[0],  # the suit to follow (an over may change it)
            "penalty": 0,  # cards to draw because of sevens
            "ace": False,  # an ace waits for an answer
            "idle": 0,  # turns in a row in which nobody could play or draw
            "log": [],
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [state["order"][state["turn"]]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        self.play(state, seat, move, rng)

    def play(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        """Play a card or draw, changing ``state`` in place."""
        if move.get("draw") is True:
            self._draw_turn(state, seat, rng)
            return
        card = move.get("card")
        hand = state["hands"][seat]
        if not isinstance(card, str) or card not in hand:
            raise IllegalMove("you do not have that card")
        if card not in playable(state, hand):
            raise IllegalMove("that card does not fit")
        suit = card[0]
        if card[1] == "O":
            suit = move.get("suit")
            if not isinstance(suit, str) or len(suit) != 1 or suit not in SUITS:
                raise IllegalMove("name a suit")
        hand.remove(card)
        state["pile"].append(state["top"])
        state["top"] = card
        state["suit"] = suit
        state["idle"] = 0
        self._log(state, seat, "over" if card[1] == "O" else "play", card=card, suit=suit)
        if not hand:
            finish(state, seat, "cards_out")
            return
        if len(hand) == 1:
            if move.get("call") is True:
                self._log(state, seat, "makao")
            else:
                self._log(state, seat, "forgot", n=self._take(state, seat, FORGOT_CARDS, rng))
        if card[1] == "7":
            state["penalty"] += SEVEN_CARDS
        state["ace"] = card[1] == "A"
        self._advance(state)

    def _draw_turn(self, state: State, seat: int, rng: random.Random) -> None:
        """Draw the penalty, or one card, instead of playing."""
        if state["ace"]:
            state["ace"] = False
            self._log(state, seat, "missed")
        else:
            drawn = self._take(state, seat, state["penalty"] or 1, rng)
            state["penalty"] = 0
            state["idle"] = 0 if drawn else state["idle"] + 1
            self._log(state, seat, "draw", n=drawn)
        players = self.active_seats(state, state["order"])
        if state["idle"] >= len(players):
            # No card is left to draw and nobody plays: the fewest cards win.
            fewest = min(len(state["hands"][s]) for s in players)
            best = [s for s in players if len(state["hands"][s]) == fewest]
            finish(state, best[0] if len(best) == 1 else None, "stuck")
            return
        self._advance(state)

    def _advance(self, state: State) -> None:
        """Pass the turn on; who cannot answer an ace misses it at once."""
        state["turn"] = next_in_order(state["order"], state["turn"], state["left"])
        seat = state["order"][state["turn"]]
        if state["ace"] and not playable(state, state["hands"][seat]):
            state["ace"] = False
            self._log(state, seat, "missed")
            state["turn"] = next_in_order(state["order"], state["turn"], state["left"])

    @staticmethod
    def _take(state: State, seat: int, count: int, rng: random.Random) -> int:
        """Draw cards, reshuffling the played ones if needed; return how many there were."""
        for taken in range(count):
            if not state["talon"]:
                state["talon"] = shuffled(state["pile"], rng)
                state["pile"] = []
            if not state["talon"]:
                return taken
            state["hands"][seat].append(state["talon"].pop())
        return count

    @staticmethod
    def _log(state: State, seat: int, kind: str, **extra: Any) -> None:
        state["log"] = [*state["log"], {"seat": seat, "kind": kind, **extra}][-MAX_LOG:]

    def _skip(self, state: State, rng: random.Random) -> None:
        self._draw_turn(state, state["order"][state["turn"]], rng)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        players = self.active_seats(state, state["order"])
        if len(players) < 2:
            finish(state, players[0] if players else None, "resigned" if players else "abandoned")
            return
        # Under the talon, not on the pile: the others have not seen these cards.
        state["talon"] = [*state["hands"][seat], *state["talon"]]
        state["hands"][seat] = []
        if state["order"][state["turn"]] == seat:
            self._advance(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        hidden = {key: value for key, value in state.items() if key not in ("hands", "talon")}
        hand = [] if seat is None else state["hands"][seat]
        mine = seat is not None and seat in self.to_move(state)
        return {
            **hidden,
            "hand": arrange(hand),
            "playable": sorted(set(playable(state, hand))) if mine else [],
            "counts": [len(cards) for cards in state["hands"]],
            "talon": len(state["talon"]),
        }


RULES = Makao()
