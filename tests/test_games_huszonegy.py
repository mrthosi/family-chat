"""Unit tests of twenty-one (no Home Assistant needed)."""

from __future__ import annotations

import json
import random

import pytest

from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.huszonegy import CHIPS, RULES, value

RNG = random.Random(21)


def _state(talon: list[str], players: int = 2, laps: int = 5) -> dict:
    """Return a new game whose cards come in the given order."""
    state = RULES.new_state(players, {"laps": laps}, RNG)
    state["talon"] = talon[::-1]
    return state


def _play(state: dict, *moves: tuple[int, dict]) -> dict:
    for seat, move in moves:
        state = RULES.apply(state, seat, move, RNG)
    return state


BET = {"bet": 10}
DRAW = {"draw": True}
STAND = {"stand": True}


def test_values() -> None:
    assert value(["hA", "hK", "hO", "hU"]) == 20
    assert value(["b7", "b8", "b9", "bT"]) == 34


def test_everyone_acts_at_once_and_ties_go_to_the_bank() -> None:
    state = _state(["hT", "h8", "bT", "b9", "lT", "l8"])
    assert RULES.to_move(state) == [0, 1]
    # Seat 1 may bet and finish before seat 0 does anything.
    state = _play(state, (1, BET), (1, STAND))
    assert RULES.to_move(state) == [0]
    state = _play(state, (0, {"bet": 20}), (0, STAND))
    # Bank 18: seat 1 has 18 (tie, lost), seat 0 has 19.
    assert state["last"]["points"] == 18
    assert state["chips"] == [CHIPS + 20, CHIPS - 10]
    assert state["round"] == 2
    assert RULES.to_move(state) == [0, 1]


def test_standing_needs_fifteen_points() -> None:
    state = _play(_state(["hT", "hK", "hU", "hO"]), (0, BET))
    with pytest.raises(IllegalMove):
        RULES.apply(state, 0, STAND, RNG)
    state = _play(state, (0, DRAW))  # 16
    assert _play(state, (0, STAND))["phase"][0] == "stand"


def test_twenty_one_stands_and_more_is_bust() -> None:
    state = _play(_state(["hT", "hA", "bT", "b8", "lT", "l9", "l8"]), (0, BET))
    assert state["phase"][0] == "stand"
    state = _play(state, (1, BET), (1, DRAW))
    assert state["last"]["results"][1]["phase"] == "bust"
    assert state["chips"][1] == CHIPS - 10


def test_two_aces_win_without_the_bank() -> None:
    state = _play(_state(["hA", "bA", "hT", "hK", "l9"]), (0, BET), (1, BET), (1, DRAW))
    assert state["last"]["bank"] == []  # nobody was left to beat
    assert state["chips"] == [CHIPS + 10, CHIPS - 10]


def test_two_aces_of_the_bank() -> None:
    state = _state(["hA", "bA", "hT", "h9", "lA", "aA"])
    state = _play(state, (0, BET), (1, BET), (1, STAND))
    assert state["last"]["aces"] is True
    assert state["chips"] == [CHIPS + 10, CHIPS - 10]


def test_bank_draws_to_seventeen_and_may_go_over() -> None:
    state = _state(["hT", "h7", "bT", "b8", "l8", "l8", "a9"])
    state = _play(state, (0, BET), (0, STAND), (1, BET), (1, STAND))
    assert state["last"]["points"] == 25
    assert state["chips"] == [CHIPS + 10] * 2


@pytest.mark.parametrize("bet", [0, -5, 7, 105, True, "5", None])
def test_invalid_bets(bet: object) -> None:
    with pytest.raises(IllegalMove):
        RULES.apply(_state([]), 0, {"bet": bet}, RNG)


def test_broke_players_are_out_and_the_last_one_wins() -> None:
    state = _state(["hT", "h8", "h9", "bT", "b7", "lT", "l8"], players=3)
    state = _play(state, (0, {"bet": 100}), (0, DRAW), (1, BET), (1, STAND))
    state = RULES.apply(state, 0, {"skip": True}, RNG)  # seat 2 did not answer
    assert state["last"]["results"][0]["phase"] == "bust"
    assert [entry["seat"] for entry in state["last"]["results"]] == [0, 1]
    assert state["chips"] == [0, CHIPS - 10, CHIPS]
    assert RULES.to_move(state) == [1, 2]
    state["talon"] = ["h9", "h8", "hT"]
    state = _play(state, (1, {"bet": 90}), (1, DRAW))
    state = RULES.apply(state, 0, {"skip": True}, RNG)
    assert state["result"] == {"winner": 2, "reason": "score"}


def test_everyone_broke() -> None:
    state = _state(["hT", "h8", "h9"], players=1)
    state = _play(state, (0, {"bet": 100}), (0, DRAW))
    assert state["result"] == {"winner": None, "reason": "bank"}


def test_quit() -> None:
    state = _play(
        _state(["hT", "h8", "bT", "b7", "lT", "l9"], players=3), (0, BET), (0, STAND), (1, BET), (1, STAND)
    )
    state = RULES.drop(state, 2, RNG)  # the round only waited for them
    assert state["round"] == 2
    assert RULES.to_move(state) == [0, 1]
    state = RULES.drop(state, 0, RNG)
    assert state["result"] == {"winner": 1, "reason": "resigned"}


@pytest.mark.parametrize("players", [1, 2, 5, 6, 10])
def test_random_games(players: int) -> None:
    """The cards never run out, hidden cards stay hidden, and every game ends."""
    for seed in range(40):
        rng = random.Random(seed)
        state = RULES.new_state(players, {"laps": 15}, rng)
        for _ in range(5000):
            if RULES.outcome(state):
                break
            seat = rng.choice(RULES.to_move(state))
            for watcher in (None, *range(players)):
                view = RULES.view(state, watcher)
                assert "hands" not in view and "talon" not in view
                assert view["hand"] == ([] if watcher is None else state["hands"][watcher])
            if state["phase"][seat] == "bet":
                move = {"bet": rng.randrange(5, min(state["chips"][seat], 40) + 1, 5)}
            else:
                # Mostly drawing: the hardest case for the pack.
                move = STAND if value(state["hands"][seat]) >= 15 and rng.random() < 0.3 else DRAW
            state = json.loads(json.dumps(RULES.apply(state, seat, move, rng)))
            assert all(chips >= 0 and chips % 5 == 0 for chips in state["chips"])
        assert RULES.outcome(state)
