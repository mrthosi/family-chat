"""Unit tests of the team games (no Home Assistant needed)."""

from __future__ import annotations

import random

import pytest

from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.content import load
from custom_components.family_chat.games.spy import RULES as SPY
from custom_components.family_chat.games.teamquiz import RULES as TEAMQUIZ

RNG = random.Random(11)


def test_spy_places() -> None:
    places = load("spy")
    assert len(places["en"]) == len(places["hu"]) >= 30


def _spy_game(players: int = 4) -> dict:
    options = SPY.check_options({"lang": "hu", "questions": 6})
    return SPY.new_state(players, options, RNG)


def test_spy_views_and_questions() -> None:
    state = _spy_game()
    spy = state["spy"]
    other = next(seat for seat in range(4) if seat != spy)
    assert SPY.view(state, spy)["place"] is None
    assert SPY.view(state, spy)["spy"] == spy
    assert SPY.view(state, other)["place"] == state["place"]
    assert SPY.view(state, other)["spy"] is None
    asker = state["asker"]
    target = (asker + 1) % 4
    with pytest.raises(IllegalMove):
        SPY.apply(state, asker, {"to": asker, "ask": "Hmm?"}, RNG)
    state = SPY.apply(state, asker, {"to": target, "ask": "Mit viselsz?"}, RNG)
    assert SPY.to_move(state) == [target]
    state = SPY.apply(state, target, {"answer": "Fürdőruhát."}, RNG)
    assert state["log"][-1]["answer"] == "Fürdőruhát."
    assert SPY.to_move(state) == [target]  # who answered asks next


def test_spy_wrong_guess_and_right_guess() -> None:
    state = _spy_game()
    state["asker"] = state["spy"]
    other = next(seat for seat in range(4) if seat != state["spy"])
    with pytest.raises(IllegalMove):
        SPY.apply({**state, "asker": other}, other, {"guess": 0}, RNG)
    wrong = (state["place"] + 1) % len(state["places"])
    lost = SPY.apply(state, state["spy"], {"guess": wrong}, RNG)
    assert lost["result"]["reason"] == "spy_wrong"
    assert state["spy"] not in lost["result"]["winners"]
    won = SPY.apply(state, state["spy"], {"guess": state["place"]}, RNG)
    assert won["result"]["winners"] == [state["spy"]]


def test_spy_vote() -> None:
    state = _spy_game()
    state = SPY.apply(state, 0, {"skip": True}, RNG)  # the host calls the vote
    assert state["phase"] == "vote"
    spy = state["spy"]
    for seat in range(4):
        target = spy if seat != spy else (spy + 1) % 4
        state = SPY.apply(state, seat, {"vote": target}, RNG)
    # Nobody sees the others' votes until the game is over.
    assert [seat for seat, vote in SPY.view(state, 0)["votes"].items() if vote >= 0] == ["0"]
    # Caught: the spy has one last guess.
    assert state["phase"] == "guess" and SPY.to_move(state) == [spy]
    state = SPY.apply(state, spy, {"guess": (state["place"] + 1) % len(state["places"])}, RNG)
    assert state["result"]["reason"] == "spy_caught"
    expected = {str(seat): spy if seat != spy else (spy + 1) % 4 for seat in range(4)}
    assert SPY.view(state, 0)["votes"] == expected
    assert sorted(state["result"]["winners"]) == [seat for seat in range(4) if seat != spy]


def test_spy_escapes_on_tie() -> None:
    state = _spy_game(3)
    state = SPY.apply(state, 0, {"skip": True}, RNG)
    for seat in range(3):
        state = SPY.apply(state, seat, {"vote": (seat + 1) % 3}, RNG)
    assert state["result"]["reason"] == "spy_escaped"
    assert state["result"]["winners"] == [state["spy"]]


def test_teamquiz_teams_lock_and_score() -> None:
    options = TEAMQUIZ.check_options({"lang": "en", "questions": 5})
    state = TEAMQUIZ.new_state(3, options, RNG)
    big, small = state["teams"]
    assert len(big) == 2 and len(small) == 1
    assert state["helped"] == 1 and state["hint"] is not None
    assert TEAMQUIZ.view(state, small[0])["hint"] == state["hint"]
    assert TEAMQUIZ.view(state, big[0])["hint"] is None
    correct = state["questions"][0]["correct"]
    # The computer strikes out two wrong answers, never the right one.
    assert len(state["hint"]) == 2 and correct not in state["hint"]
    with pytest.raises(IllegalMove):
        TEAMQUIZ.apply(state, small[0], {"answer": state["hint"][0]}, RNG)
    # Team chat stays in the team.
    state = TEAMQUIZ.apply(state, big[0], {"say": "I think it's A"}, RNG)
    assert TEAMQUIZ.view(state, big[1])["chat"][-1]["text"] == "I think it's A"
    assert TEAMQUIZ.view(state, small[0])["chat"] == []
    # Two members: both must agree to lock.
    state = TEAMQUIZ.apply(state, big[0], {"answer": correct}, RNG)
    assert state["locked"][0] is None
    assert TEAMQUIZ.view(state, small[0])["picks"] == {}
    state = TEAMQUIZ.apply(state, big[1], {"answer": (correct + 1) % 4}, RNG)
    state = TEAMQUIZ.apply(state, big[1], {"answer": correct}, RNG)  # changed their mind
    assert state["locked"][0] == correct
    assert TEAMQUIZ.view(state, small[0])["locked"] == [-1, None]
    with pytest.raises(IllegalMove):
        TEAMQUIZ.apply(state, big[0], {"answer": 0}, RNG)
    wrong = next(i for i in range(4) if i != correct and i not in state["hint"])
    state = TEAMQUIZ.apply(state, small[0], {"answer": wrong}, RNG)
    assert state["index"] == 1 and state["scores"] == [1, 0]
    for _ in range(4):
        state = TEAMQUIZ.apply(state, 0, {"skip": True}, RNG)
    assert state["result"]["winners"] == big


def test_teamquiz_even_no_helper_and_drop() -> None:
    options = TEAMQUIZ.check_options({"lang": "hu", "questions": 5})
    state = TEAMQUIZ.new_state(4, options, RNG)
    assert state["helped"] is None
    a, b = state["teams"]
    state = TEAMQUIZ.apply(state, a[0], {"answer": 0}, RNG)
    # a[1] leaves: a[0] alone is now the majority of team A.
    state = TEAMQUIZ.drop(state, a[1], RNG)
    assert state["locked"][0] == 0
    state = TEAMQUIZ.drop(state, b[0], RNG)
    state = TEAMQUIZ.drop(state, b[1], RNG)
    assert state["index"] == 1 or TEAMQUIZ.outcome(state) is not None
