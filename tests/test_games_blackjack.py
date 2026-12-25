"""Unit tests of black jack (no Home Assistant needed)."""

from __future__ import annotations

import json
import random

import pytest

from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.blackjack import CHIPS, RULES, count, natural

RNG = random.Random(21)


def _state(bank: list[str], talon: list[str], players: int = 1, laps: int = 5) -> dict:
    """Return a new game with the bank's two cards and the cards to come."""
    state = RULES.new_state(players, {"laps": laps}, RNG)
    state["bank"] = bank
    state["talon"] = talon[::-1]
    return state


def _play(state: dict, *moves: tuple[int, dict]) -> dict:
    for seat, move in moves:
        state = RULES.apply(state, seat, move, RNG)
    return state


BET = {"bet": 10}
DRAW = {"draw": True}
STAND = {"stand": True}
DOUBLE = {"double": True}
SPLIT = {"split": True}


@pytest.mark.parametrize(
    ("cards", "points", "soft"),
    [
        (["sA", "h6"], 17, True),
        (["sA", "h6", "dK"], 17, False),
        (["sA", "hA"], 12, True),
        (["sA", "hA", "d9"], 21, True),
        (["sJ", "hQ", "dK"], 30, False),
        (["sT", "h2"], 12, False),
    ],
)
def test_count(cards: list[str], points: int, soft: bool) -> None:
    assert count(cards) == (points, soft)


def test_natural_needs_two_cards() -> None:
    assert natural(["sA", "hK"])
    assert not natural(["s7", "h7", "d7"])


def test_everyone_acts_at_once_and_a_tie_gives_the_bet_back() -> None:
    state = _state(["sT", "h8"], ["sK", "h8", "sQ", "h9"], players=2)
    assert RULES.to_move(state) == [0, 1]
    state = _play(state, (1, BET), (1, STAND))  # 18
    assert RULES.to_move(state) == [0]
    state = _play(state, (0, {"bet": 20}), (0, STAND))  # 19
    assert state["chips"] == [CHIPS + 20, CHIPS]
    assert [entry["hands"][0]["ended"] for entry in state["last"]["results"]] == ["win", "push"]
    assert state["round"] == 2


@pytest.mark.parametrize(("bet", "won"), [(5, 10), (10, 15), (15, 25), (20, 30)])
def test_black_jack_pays_three_to_two_rounded_up(bet: int, won: int) -> None:
    state = _play(_state(["sT", "h5"], ["sA", "hK"]), (0, {"bet": bet}))
    assert state["chips"] == [CHIPS + won]
    assert len(state["last"]["bank"]) == 2  # nobody was left to draw for


def test_black_jack_of_both_is_a_tie() -> None:
    state = _play(_state(["sT", "hA"], ["sA", "hK"]), (0, BET))
    assert state["last"]["blackjack"] is True
    assert state["chips"] == [CHIPS]


def test_black_jack_of_the_bank_beats_21() -> None:
    state = _play(_state(["sT", "hA"], ["s5", "h6", "dT"]), (0, BET), (0, DRAW))
    assert state["last"]["results"][0]["hands"][0] == {
        "cards": ["s5", "h6", "dT"],
        "points": 21,
        "ended": "lose",
    }
    assert state["chips"] == [CHIPS - 10]


def test_black_jack_of_the_bank_takes_the_original_bet_only() -> None:
    doubled = _play(_state(["sT", "hA"], ["s5", "h6", "d2"]), (0, BET), (0, DOUBLE))
    assert doubled["chips"] == [CHIPS - 10]
    split = _state(["sT", "hA"], ["s8", "h8", "dT", "dJ", "dQ"])
    split = _play(split, (0, BET), (0, SPLIT), (0, DRAW), (0, STAND))  # one hand bust
    assert split["chips"] == [CHIPS - 10]


def test_bust_loses_even_if_the_bank_goes_over() -> None:
    state = _state(["sT", "h6"], ["sT", "h6", "s9", "h9", "dT", "dK"], players=2)
    state = _play(state, (0, BET), (1, BET), (1, STAND), (0, DRAW))
    assert state["last"]["points"] == 26
    assert state["chips"] == [CHIPS - 10, CHIPS + 10]


def test_bank_stands_on_soft_17() -> None:
    state = _play(_state(["sA", "h6"], ["sT", "h8"]), (0, BET), (0, STAND))
    assert state["last"]["bank"] == ["sA", "h6"]
    assert state["chips"] == [CHIPS + 10]


def test_double() -> None:
    state = _play(_state(["sT", "h7"], ["s5", "h6", "d9"]), (0, BET), (0, DOUBLE))
    assert state["chips"] == [CHIPS + 20]
    state = _play(_state(["sT", "h7"], ["s2", "h3", "d4"]), (0, BET), (0, DRAW))
    assert RULES.view(state, 0)["can_double"] is False
    with pytest.raises(IllegalMove):  # three cards
        _play(state, (0, DOUBLE))
    with pytest.raises(IllegalMove):  # not enough chips
        _play(_state(["sT", "h7"], ["s5", "h6"]), (0, {"bet": 55}), (0, DOUBLE))


def test_split() -> None:
    state = _play(_state(["sT", "h7"], ["sK", "hT", "d9", "d5", "d2"]), (0, BET), (0, SPLIT))
    view = RULES.view(state, 0)
    assert [hand["cards"] for hand in view["hands"]] == [["sK", "d9"], ["hT", "d5"]]
    assert view["current"] == 0
    assert view["can_split"] is False
    state = _play(state, (0, STAND))
    assert RULES.view(state, 0)["current"] == 1
    state = _play(state, (0, DOUBLE))  # 17 for twice the bet: a tie
    assert state["chips"] == [CHIPS + 10]


def test_split_aces_get_one_card_and_no_black_jack() -> None:
    state = _play(_state(["sT", "h7"], ["sA", "hA", "dK", "d5"]), (0, BET), (0, SPLIT))
    ended = [(hand["points"], hand["ended"]) for hand in state["last"]["results"][0]["hands"]]
    assert ended == [(21, "win"), (16, "lose")]
    assert state["chips"] == [CHIPS]


def test_split_needs_a_pair() -> None:
    with pytest.raises(IllegalMove):
        _play(_state(["sT", "h7"], ["s8", "h9"]), (0, BET), (0, SPLIT))


@pytest.mark.parametrize("bet", [0, -5, 7, 105, True, "5", None])
def test_invalid_bets(bet: object) -> None:
    with pytest.raises(IllegalMove):
        _play(_state(["sT", "h7"], []), (0, {"bet": bet}))


def test_the_open_card_is_shown_after_betting_only() -> None:
    state = _play(_state(["sT", "h7"], ["s2", "h9"], players=2), (0, BET))
    assert RULES.view(state, 0)["open"] == "sT"
    assert RULES.view(state, 1)["open"] is None
    assert RULES.view(state, None)["open"] is None


def test_skip_and_broke() -> None:
    state = _state(["sT", "h9"], ["s8", "h8", "sT", "h8"], players=3)
    state = _play(state, (0, BET), (0, STAND), (1, {"bet": 100}))
    state = RULES.apply(state, 0, {"skip": True}, RNG)  # seat 1 stands, seat 2 sits out
    assert [entry["seat"] for entry in state["last"]["results"]] == [0, 1]
    assert state["chips"] == [CHIPS - 10, 0, CHIPS]
    assert RULES.to_move(state) == [0, 2]


def test_everyone_broke() -> None:
    state = _play(_state(["sT", "h9"], ["sT", "h8"]), (0, {"bet": 100}), (0, STAND))
    assert state["result"] == {"winner": None, "reason": "bank"}


def test_quit() -> None:
    state = _state(["sT", "h7"], ["sT", "h9", "dT", "d9"], players=3)
    state = _play(state, (0, BET), (0, STAND), (1, BET), (1, STAND))
    state = RULES.drop(state, 2, RNG)  # the round only waited for them
    assert state["round"] == 2
    state = RULES.drop(state, 0, RNG)
    assert state["result"] == {"winner": 1, "reason": "resigned"}


@pytest.mark.parametrize("players", [1, 2, 10])
def test_random_games(players: int) -> None:
    """The bank's hidden card stays hidden, nobody owes chips, and every game ends."""
    for seed in range(40):
        rng = random.Random(seed)
        state = RULES.new_state(players, {"laps": 15}, rng)
        for _ in range(5000):
            if RULES.outcome(state):
                break
            seat = rng.choice(RULES.to_move(state))
            for watcher in (None, *range(players)):
                view = RULES.view(state, watcher)
                assert "bank" not in view and "talon" not in view
                assert len(view["hands"]) == (0 if watcher is None else len(state["hands"][watcher]))
            view = RULES.view(state, seat)
            if view["current"] is None:
                move = {"bet": rng.randrange(5, min(state["chips"][seat], 60) + 1, 5)}
            elif view["can_split"]:
                move = SPLIT
            elif view["can_double"] and rng.random() < 0.3:
                move = DOUBLE
            else:
                move = STAND if rng.random() < 0.3 else DRAW
            state = json.loads(json.dumps(RULES.apply(state, seat, move, rng)))
            assert all(chips >= 0 and chips % 5 == 0 for chips in state["chips"])
        assert RULES.outcome(state)
