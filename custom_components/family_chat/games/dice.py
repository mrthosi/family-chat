"""Dice poker: five dice, up to three rolls a turn, thirteen boxes to fill.

Scoring follows the well-known family dice game: the upper section counts
one face (35 bonus points for 63 or more), the lower section scores
combinations.

Joker rule: five of a kind when the "5 of a kind" box is already filled earns
a 100 point bonus if that box holds 50. The dice must then go in the matching
upper box if it is still open; otherwise any open lower box scores in full
(25, 30 or 40 for the full house and straights); only when the lower section
is full may another upper box be zeroed.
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
FIVE_BONUS = 100
JOKER_POINTS = {"full_house": 25, "small_straight": 30, "large_straight": 40}


def is_joker(dice: list[int], sheet: dict[str, int] | None) -> bool:
    """Return whether the joker rule applies: five of a kind, its box filled."""
    return bool(sheet) and "five_kind" in sheet and len(set(dice)) == 1 and dice[0] > 0


def allowed(dice: list[int], sheet: dict[str, int]) -> list[str]:
    """Return the boxes the dice may go in."""
    open_boxes = [box for box in BOXES if box not in sheet]
    if not is_joker(dice, sheet):
        return open_boxes
    upper = UPPER[dice[0] - 1]
    if upper not in sheet:
        return [upper]
    lower = [box for box in open_boxes if box in LOWER]
    return lower or open_boxes


def score(box: str, dice: list[int], sheet: dict[str, int] | None = None) -> int:
    """Return what the dice are worth in a box (``sheet`` enables the joker rule)."""
    if box in JOKER_POINTS and is_joker(dice, sheet):
        return JOKER_POINTS[box]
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


def total(sheet: dict[str, int], extra: int = 0) -> int:
    """Return the total of a score sheet, with the upper and 5 of a kind bonuses."""
    upper = sum(sheet.get(box, 0) for box in UPPER)
    return sum(sheet.values()) + (BONUS if upper >= BONUS_AT else 0) + extra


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
            "extra": [0] * players,  # 5 of a kind bonuses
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
        dice = state["dice"]
        if box not in allowed(dice, sheet):
            raise IllegalMove("joker: box not allowed")
        extra = state.setdefault("extra", [0] * len(state["sheets"]))
        bonus = FIVE_BONUS if is_joker(dice, sheet) and sheet["five_kind"] == 50 else 0
        extra[seat] += bonus
        points = score(box, dice, sheet)
        sheet[box] = points
        state["scores"][seat] = total(sheet, extra[seat])
        state["last"] = {"seat": seat, "box": box, "points": points, "dice": dice, "bonus": bonus}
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
