"""Dice poker: five dice, up to three rolls a turn, thirteen boxes to fill.

Scoring follows the well-known family dice game: the upper section counts
one face (35 bonus points for 63 or more), the lower section scores
combinations.
"""

from __future__ import annotations

from collections import Counter
import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, next_in_order

UPPER = ("ones", "twos", "threes", "fours", "fives", "sixes")
LOWER = (
    "three_kind",
    "four_kind",
    "full_house",
    "small_straight",
    "large_straight",
    "five_kind",
    "chance",
)
BOXES = UPPER + LOWER
BONUS_AT = 63
BONUS = 35
ROLLS = 3


def score(box: str, dice: list[int]) -> int:
    """Return what the dice are worth in a box."""
    counts = Counter(dice)
    most = max(counts.values())
    faces = set(dice)
    if box in UPPER:
        face = UPPER.index(box) + 1
        return face * counts[face]
    if box == "three_kind":
        return sum(dice) if most >= 3 else 0
    if box == "four_kind":
        return sum(dice) if most >= 4 else 0
    if box == "full_house":
        return 25 if sorted(counts.values()) == [2, 3] else 0
    if box == "small_straight":
        runs = ({1, 2, 3, 4}, {2, 3, 4, 5}, {3, 4, 5, 6})
        return 30 if any(run <= faces for run in runs) else 0
    if box == "large_straight":
        return 40 if faces in ({1, 2, 3, 4, 5}, {2, 3, 4, 5, 6}) else 0
    if box == "five_kind":
        return 50 if most == 5 else 0
    return sum(dice)  # chance


def total(sheet: dict[str, int]) -> int:
    """Return the total of a score sheet, with the upper bonus."""
    upper = sum(sheet.get(box, 0) for box in UPPER)
    return sum(sheet.values()) + (BONUS if upper >= BONUS_AT else 0)


class DicePoker(GroupRules):
    """State: turn order, the dice of the current turn and every score sheet."""

    info = GameInfo(
        id="dice",
        min_players=2,
        max_players=8,
        kinds=("direct", "group", "wall"),
        lobby=True,
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        order = list(range(players))
        rng.shuffle(order)
        return {
            "order": order,
            "turn": 0,
            "dice": [0] * 5,
            "held": [False] * 5,
            "rolls": 0,
            "sheets": [{} for _ in range(players)],
            "scores": [0] * players,
            "last": None,  # {"seat", "box", "points", "dice"} of the previous turn
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [state["order"][state["turn"]]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        if move.get("roll") is True:
            if state["rolls"] >= ROLLS:
                raise IllegalMove("no rolls left")
            held = move.get("held", [False] * 5)
            if not isinstance(held, list) or len(held) != 5 or not all(isinstance(h, bool) for h in held):
                raise IllegalMove("invalid held")
            if state["rolls"] == 0:
                held = [False] * 5
            state["dice"] = [d if h else rng.randint(1, 6) for d, h in zip(state["dice"], held, strict=True)]
            state["held"] = held
            state["rolls"] += 1
            return
        box = move.get("box")
        if box not in BOXES:
            raise IllegalMove("invalid box")
        sheet = state["sheets"][seat]
        if box in sheet:
            raise IllegalMove("box already used")
        if state["rolls"] == 0:
            raise IllegalMove("roll first")
        points = score(box, state["dice"])
        sheet[box] = points
        state["scores"][seat] = total(sheet)
        state["last"] = {"seat": seat, "box": box, "points": points, "dice": state["dice"]}
        self._next_turn(state)

    def _next_turn(self, state: State) -> None:
        state["dice"] = [0] * 5
        state["held"] = [False] * 5
        state["rolls"] = 0
        players = self.active_seats(state, state["order"])
        if not players:
            finish(state, None, "abandoned")
            return
        if all(len(state["sheets"][seat]) == len(BOXES) for seat in players):
            self.finish_by_score(state, state["scores"], players)
            return
        index = state["turn"]
        while True:
            index = next_in_order(state["order"], index, state["left"])
            if len(state["sheets"][state["order"][index]]) < len(BOXES):
                break
        state["turn"] = index

    def _skip(self, state: State, rng: random.Random) -> None:
        state["last"] = None
        self._next_turn(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if (
            state["order"][state["turn"]] == seat
            or not self.active_seats(state, state["order"])
            or all(len(state["sheets"][s]) == len(BOXES) for s in self.active_seats(state, state["order"]))
        ):
            self._next_turn(state)


RULES = DicePoker()
