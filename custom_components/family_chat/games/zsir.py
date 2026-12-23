"""Zsírozás: win tricks with aces and tens in them (Hungarian pack).

Everyone holds four cards. Any card may be played to a trick; it is taken by
the last card of the rank that was led, and sevens stand for any rank. If the
other side is winning once everyone has played, the leader may go on with
another card of that rank or a seven, and everyone plays again. After a trick
the hands are filled up from the talon, the winner first, and the winner leads.

Two play against each other, four in pairs, three each for themselves with
two eights left out, five each for themselves with two packs less four eights.
Aces and tens are worth 10 points, 80 in a pack. The most
points win; if that is a tie, whoever took the last trick.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, finish_team
from .cards import arrange, pack, shuffled

HAND = 4
FAT = "AT"
FAT_POINTS = 10
EIGHTS_OUT = {3: 2, 5: 4}  # players -> eights left out


def points(cards: list[str]) -> int:
    """Return what the cards are worth."""
    return FAT_POINTS * sum(card[1] in FAT for card in cards)


def takes(card: str, rank: str) -> bool:
    """Return whether a card takes over a trick led with ``rank``."""
    return card[1] in (rank, "7")


def discard(hand: list[str]) -> str:
    """Return the least useful card of a hand."""
    return min(hand, key=lambda card: (card[1] == "7", card[1] in FAT, hand.count(card), card))


class Zsir(GroupRules):
    """Rules of zsírozás."""

    info = GameInfo(id="zsir", min_players=2, max_players=5, kinds=("direct", "group", "wall"), lobby=True)

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        order = list(range(players))
        rng.shuffle(order)
        cards = pack(2 if players == 5 else 1)
        # Eights are left out so that everyone gets the same number of cards.
        for card in rng.sample([card for card in cards if card[1] == "8"], EIGHTS_OUT.get(players, 0)):
            cards.remove(card)
        talon = shuffled(cards, rng)
        # Partners sit opposite each other.
        teams = [[order[0], order[2]], [order[1], order[3]]] if players == 4 else [[seat] for seat in order]
        return {
            "order": order,
            "teams": teams,
            "hands": [[talon.pop() for _ in range(HAND)] for _ in range(players)],
            "talon": talon,
            "leader": order[0],
            "trick": [],  # [seat, card] in the order played
            "asking": False,  # the leader decides whether to go on with the trick
            "last": None,  # {"cards", "seat", "points"} of the previous trick
            "played": [],  # cards of the finished tricks
            "scores": [0] * len(teams),
            "left": [],
            "result": None,
        }

    @staticmethod
    def team_of(state: State, seat: int) -> int:
        """Return the index of a seat's team."""
        return next(index for index, team in enumerate(state["teams"]) if seat in team)

    @staticmethod
    def winning(state: State) -> int:
        """Return the seat that is taking the trick at the moment."""
        rank = state["trick"][0][1][1]
        return next(seat for seat, card in reversed(state["trick"]) if takes(card, rank))

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        if state["asking"]:
            return [state["leader"]]
        order = state["order"]
        return [order[(order.index(state["leader"]) + len(state["trick"])) % len(order)]]

    def allowed(self, state: State, seat: int) -> list[str]:
        """Return the cards a seat may play when it is its turn."""
        hand = state["hands"][seat]
        if state["asking"]:
            rank = state["trick"][0][1][1]
            return [card for card in hand if takes(card, rank)]
        return list(hand)

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        self.play(state, seat, move)
        self._play_for_absent(state)

    def play(self, state: State, seat: int, move: Move) -> None:
        """Play a card, or let the trick go, changing ``state`` in place."""
        if move.get("stop") is True:
            if not state["asking"]:
                raise IllegalMove("play a card")
            self._end_trick(state)
            return
        card = move.get("card")
        if not isinstance(card, str) or card not in state["hands"][seat]:
            raise IllegalMove("you do not have that card")
        if card not in self.allowed(state, seat):
            raise IllegalMove("only the rank that was led or a seven goes on")
        state["asking"] = False
        state["hands"][seat].remove(card)
        state["trick"].append([seat, card])
        if len(state["trick"]) % len(state["order"]):
            return
        leader = state["leader"]
        rank = state["trick"][0][1][1]
        beaten = self.team_of(state, self.winning(state)) != self.team_of(state, leader)
        if beaten and any(takes(own, rank) for own in state["hands"][leader]):
            state["asking"] = True
        else:
            self._end_trick(state)

    def _end_trick(self, state: State) -> None:
        winner = self.winning(state)
        cards = [card for _, card in state["trick"]]
        worth = points(cards)
        state["scores"][self.team_of(state, winner)] += worth
        state["last"] = {"cards": state["trick"], "seat": winner, "points": worth}
        state["played"] += cards
        state["trick"] = []
        state["asking"] = False
        state["leader"] = winner
        order = state["order"]
        start = order.index(winner)
        while state["talon"] and len(state["hands"][winner]) < HAND:
            # The talon always holds a card for everyone.
            for step in range(len(order)):
                state["hands"][order[(start + step) % len(order)]].append(state["talon"].pop())
        if not state["hands"][winner]:
            self._finish(state, winner)

    def _finish(self, state: State, last: int) -> None:
        best = max(state["scores"])
        top = [index for index, score in enumerate(state["scores"]) if score == best]
        if len(top) > 1 and self.team_of(state, last) in top:
            finish_team(state, state["teams"][self.team_of(state, last)], "last_trick")
        elif len(top) > 1:
            finish(state, None, "score")
        else:
            finish_team(state, state["teams"][top[0]], "score")

    def _auto(self, state: State) -> None:
        """Make a simple move for whoever has to act."""
        seat = self.to_move(state)[0]
        self.play(state, seat, {"stop": True} if state["asking"] else {"card": discard(state["hands"][seat])})

    def _play_for_absent(self, state: State) -> None:
        """The cards of those who quit are played for them, so the game can go on."""
        while (seats := self.to_move(state)) and seats[0] in state["left"]:
            self._auto(state)

    def _skip(self, state: State, rng: random.Random) -> None:
        self._auto(state)
        self._play_for_absent(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        teams = [team for team in state["teams"] if self.active_seats(state, team)]
        if not teams:
            finish(state, None, "abandoned")
        elif len(teams) == 1:
            finish_team(state, teams[0], "resigned")
        else:
            self._play_for_absent(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        hidden = {key: value for key, value in state.items() if key not in ("hands", "talon")}
        mine = seat is not None and seat in self.to_move(state)
        return {
            **hidden,
            "hand": [] if seat is None else arrange(state["hands"][seat]),
            "playable": sorted(self.allowed(state, seat)) if mine and seat is not None else [],
            "counts": [len(cards) for cards in state["hands"]],
            "talon": len(state["talon"]),
            "winning": self.winning(state) if state["trick"] else None,
        }


RULES = Zsir()
