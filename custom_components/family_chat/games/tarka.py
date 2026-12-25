"""Tarka: get rid of your cards first (a pack of its own, four colours).

A card is a two-character string: the colour (``r`` red, ``y`` yellow,
``g`` green, ``b`` blue) and the symbol (``0``-``9``, ``S`` skip, ``R``
reverse, ``D`` draw two), or a wild card: ``wC`` (name the colour) and
``wF`` (name the colour, draw four).

A card must match the colour or the symbol of the top card. Who cannot or
does not want to play draws one card, and may play that card at once. House
rules on top of the usual ones:

* a draw two is passed on with a draw two, a draw four with a draw four,
  and the cards to draw add up;
* who plays their last card is called back if the next player has a reverse
  of the colour to follow: they draw two cards, and it is their turn again.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish
from .cards import shuffled

COLOURS = "rygb"
SYMBOLS = "0123456789SRD"
WILD = "w"
WILDS = ("wC", "wF")
DRAWS = {"D": 2, "F": 4}
DEAL = 7
FORGOT_CARDS = 2
CALLED_BACK_CARDS = 2
ACTION_POINTS = 20
WILD_POINTS = 50
MAX_LOG = 8


def pack() -> list[str]:
    """Return the 108 cards: one zero and two of the others per colour, four of each wild card."""
    coloured = [colour + symbol for colour in COLOURS for symbol in SYMBOLS]
    return [*coloured, *(card for card in coloured if card[1] != "0"), *WILDS * 4]


def arrange(hand: list[str]) -> list[str]:
    """Return a hand sorted by colour, then symbol, the wild cards last."""
    return sorted(hand, key=lambda card: ((COLOURS + WILD).index(card[0]), (SYMBOLS + "CF").index(card[1])))


def points(hand: list[str]) -> int:
    """Return what the cards left in a hand are worth to the winner."""
    return sum(
        WILD_POINTS if card[0] == WILD else int(card[1]) if card[1].isdigit() else ACTION_POINTS
        for card in hand
    )


def playable(state: dict[str, Any], hand: list[str]) -> list[str]:
    """Return the cards of a hand that may be played now."""
    colour, symbol = state["colour"], state["top"][1]
    if state["out"] is not None:
        return [card for card in hand if card == colour + "R"]
    if state["penalty"]:
        return [card for card in hand if card[1] == symbol]
    has_colour = any(card[0] == colour for card in hand)
    cards = [card for card in hand if card[0] in (colour, WILD) or card[1] == symbol]
    if has_colour:
        # A draw four is only for who cannot follow the colour.
        cards = [card for card in cards if card != "wF"]
    if state["drawn"]:
        return [card for card in cards if card == state["drawn"]][:1]
    return cards


class Tarka(GroupRules):
    """Rules of Tarka."""

    info = GameInfo(
        id="tarka",
        min_players=2,
        max_players=10,
        kinds=("direct", "group", "wall"),
        lobby=True,
        options={"target": (0, 200, 500)},  # points to collect; 0: a single deal
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        order = list(range(players))
        rng.shuffle(order)
        state: State = {
            "order": order,
            "target": options.get("target", 0),
            "deal": 0,
            "scores": [0] * players,
            "last": None,  # result of the deal before
            "left": [],
            "result": None,
        }
        self._new_deal(state, rng)
        return state

    def _new_deal(self, state: State, rng: random.Random) -> None:
        players = self.active_seats(state, state["order"])
        talon = shuffled(pack(), rng)
        hands: list[list[str]] = [[] for _ in state["order"]]
        for seat in players:
            hands[seat] = [talon.pop() for _ in range(DEAL)]
        # The deal opens with a number card.
        top = talon.pop(next(index for index, card in enumerate(talon) if card[1].isdigit()))
        starter = players[state["deal"] % len(players)]
        state.update(
            {
                "deal": state["deal"] + 1,
                "turn": state["order"].index(starter),
                "dir": 1,
                "hands": hands,
                "talon": talon,
                "pile": [],  # played cards under the top one
                "top": top,
                "colour": top[0],  # the colour to follow
                "penalty": 0,  # cards to draw because of draw cards
                "drawn": None,  # the card just drawn, which may be played
                "out": None,  # seat without cards that may still be called back
                "idle": 0,  # turns in a row in which nobody could play or draw
                "log": [],
            }
        )

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [state["order"][state["turn"]]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        self.play(state, seat, move, rng)

    def play(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        """Play a card, draw or pass, changing ``state`` in place."""
        if move.get("draw") is True:
            if state["out"] is not None or state["drawn"]:
                raise IllegalMove("you cannot draw now")
            self._draw_turn(state, seat, rng)
            return
        if move.get("pass") is True:
            if state["out"] is not None:
                self._go_out(state, state["out"], rng)
            elif state["drawn"]:
                state["drawn"] = None
                self._advance(state)
            else:
                raise IllegalMove("draw a card first")
            return
        card = move.get("card")
        hand = state["hands"][seat]
        if not isinstance(card, str) or card not in hand:
            raise IllegalMove("you do not have that card")
        if card not in playable(state, hand):
            raise IllegalMove("that card does not fit")
        colour = card[0]
        if colour == WILD:
            colour = move.get("colour")
            if not isinstance(colour, str) or len(colour) != 1 or colour not in COLOURS:
                raise IllegalMove("name a colour")
        hand.remove(card)
        state["pile"].append(state["top"])
        state["top"] = card
        state["colour"] = colour
        state["drawn"] = None
        state["idle"] = 0
        self._log(state, seat, "wild" if card[0] == WILD else "play", card=card, colour=colour)
        if len(hand) == 1:
            if move.get("call") is True:
                self._log(state, seat, "call")
            else:
                self._log(state, seat, "forgot", n=self._take(state, seat, FORGOT_CARDS, rng))
        if state["out"] is not None:
            self._call_back(state, seat, rng)
            return
        self._pass_on(state, card[1])
        following = state["order"][state["turn"]]
        if not hand:
            if following != seat and state["colour"] + "R" in state["hands"][following]:
                state["out"] = seat
            else:
                self._go_out(state, seat, rng)
        elif state["penalty"] and not playable(state, state["hands"][following]):
            self._draw_turn(state, following, rng)

    def _pass_on(self, state: State, symbol: str) -> None:
        """Pass the turn on with the effect of the card played."""
        state["penalty"] += DRAWS.get(symbol, 0)
        if symbol == "R":
            state["dir"] = -state["dir"]
            if len(self.active_seats(state, state["order"])) == 2:
                self._advance(state)  # between two players a reverse is a skip
        elif symbol == "S":
            self._advance(state)
            self._log(state, state["order"][state["turn"]], "missed")
        self._advance(state)

    def _call_back(self, state: State, seat: int, rng: random.Random) -> None:
        """The reverse just played by ``seat`` brings back who had run out of cards."""
        back = state["out"]
        # Cards the last card would have given are void.
        state.update({"out": None, "penalty": 0, "dir": -state["dir"]})
        drawn = self._take(state, back, CALLED_BACK_CARDS, rng)
        self._log(state, back, "back", n=drawn)
        if drawn and state["hands"][seat]:
            state["turn"] = state["order"].index(back)
        else:
            self._go_out(state, seat if drawn else back, rng)

    def _draw_turn(self, state: State, seat: int, rng: random.Random) -> None:
        """Draw the penalty, or one card, which may be played at once if it fits."""
        penalty = state["penalty"]
        drawn = self._take(state, seat, penalty or 1, rng)
        state["penalty"] = 0
        state["idle"] = 0 if drawn else state["idle"] + 1
        self._log(state, seat, "draw", n=drawn)
        players = self.active_seats(state, state["order"])
        if state["idle"] >= len(players):
            # No card is left to draw and nobody plays: the lowest hand wins.
            values = {s: points(state["hands"][s]) for s in players}
            best = [s for s in players if values[s] == min(values.values())]
            self._finish_deal(state, best[0] if len(best) == 1 else None, "stuck", rng)
            return
        if drawn and not penalty:
            state["drawn"] = state["hands"][seat][-1]
            if playable(state, state["hands"][seat]):
                return  # it may be played now
            state["drawn"] = None
        self._advance(state)

    @staticmethod
    def _advance(state: State) -> None:
        """Move the turn to the next seat still playing, in the direction of play."""
        order = state["order"]
        for _ in order:
            state["turn"] = (state["turn"] + state["dir"]) % len(order)
            if order[state["turn"]] not in state["left"]:
                return

    def _go_out(self, state: State, winner: int, rng: random.Random) -> None:
        """End the deal; the cards the last card gives are drawn first."""
        state["out"] = None
        if state["penalty"]:
            victim = state["order"][state["turn"]]
            self._log(state, victim, "draw", n=self._take(state, victim, state["penalty"], rng))
            state["penalty"] = 0
        self._finish_deal(state, winner, "cards_out", rng)

    def _finish_deal(self, state: State, winner: int | None, reason: str, rng: random.Random) -> None:
        if not state["target"]:
            finish(state, winner, reason)
            return
        seats = self.active_seats(state, state["order"])
        results = [{"seat": seat, "points": points(state["hands"][seat])} for seat in seats]
        won = sum(entry["points"] for entry in results if entry["seat"] != winner)
        if winner is not None:
            state["scores"][winner] += won
        state["last"] = {"deal": state["deal"], "winner": winner, "points": won, "results": results}
        if winner is not None and state["scores"][winner] >= state["target"]:
            finish(state, winner, "score")
        else:
            self._new_deal(state, rng)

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
        seat = state["order"][state["turn"]]
        if state["out"] is not None or state["drawn"]:
            self.play(state, seat, {"pass": True}, rng)
            return
        deal = state["deal"]
        self._draw_turn(state, seat, rng)
        if state["deal"] == deal and state["drawn"]:
            # The absent player does not play the card drawn for them.
            state["drawn"] = None
            self._advance(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        players = self.active_seats(state, state["order"])
        if len(players) < 2:
            finish(state, players[0] if players else None, "resigned" if players else "abandoned")
            return
        # Under the talon, not on the pile: the others have not seen these cards.
        state["talon"] = [*state["hands"][seat], *state["talon"]]
        state["hands"][seat] = []
        moving = state["order"][state["turn"]] == seat
        if state["out"] is not None and moving:
            # Nobody is left to call the winner back; the cards to draw are void.
            state["penalty"] = 0
            self._go_out(state, state["out"], rng)
        elif state["out"] == seat:
            state["out"] = None
            state["penalty"] = 0
        elif moving:
            state["drawn"] = None
            state["penalty"] = 0
            self._advance(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        secret = ("hands", "talon", "drawn")
        hand = [] if seat is None else state["hands"][seat]
        mine = seat is not None and seat in self.to_move(state)
        return {
            **{key: value for key, value in state.items() if key not in secret},
            "hand": arrange(hand),
            "playable": sorted(set(playable(state, hand))) if mine else [],
            "drawn": state["drawn"] if mine else None,
            "counts": [len(cards) for cards in state["hands"]],
            "talon": len(state["talon"]),
        }


RULES = Tarka()
