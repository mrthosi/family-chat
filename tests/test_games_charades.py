"""Unit tests of Say it, draw it, act it! (no Home Assistant needed)."""

from __future__ import annotations

import random

import pytest

from custom_components.family_chat.games import charades as charades_module
from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.charades import RULES as CHARADES, forbidden_in
from custom_components.family_chat.games.content import load
from custom_components.family_chat.games.sketch import simplify

RNG = random.Random(5)


class Clock:
    """A clock the tests move by hand."""

    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def clock(monkeypatch: pytest.MonkeyPatch) -> Clock:
    fake = Clock()
    monkeypatch.setattr(charades_module, "clock", fake)
    return fake


def new(players: int, **options: object) -> dict:
    return CHARADES.new_state(players, CHARADES.check_options({"lang": "hu", **options}), RNG)


def test_cards() -> None:
    cards = load("charades")
    for language in ("en", "hu"):
        assert len(cards[language]) >= 120
        words = [card["w"].casefold() for card in cards[language]]
        assert len(set(words)) == len(words)
        for card in cards[language]:
            assert len(card["t"]) == 4
            # The forbidden words are other words than the word itself.
            assert simplify(card["w"]) not in {simplify(word) for word in card["t"]}, card


def test_forbidden_words() -> None:
    words = ["strand", "víz", "nyár", "homok", "napozás"]
    assert forbidden_in("Nyáron sokan járnak oda", words)
    assert forbidden_in("vizes lesz a lábad", words)
    assert forbidden_in("STRANDON", words)
    assert forbidden_in("homokos", words)
    assert not forbidden_in("Ott fürdünk a Balatonnál", words)
    assert forbidden_in("a cold ice-cream", ["ice cream"])
    assert forbidden_in("icecream", ["ice cream"])
    assert not forbidden_in("frozen dessert in a cone", ["ice cream", "cold", "scoop", "summer"])


def test_teams_turns_and_time(clock: Clock) -> None:
    state = new(5, laps=1, mode="say", time=60)
    big, small = state["teams"]
    assert len(big) == 3 and len(small) == 2
    # Turns alternate the teams; both teams explain equally often, every player at least once.
    assert len(state["turns"]) == 6
    assert [CHARADES.team_of(state, seat) for seat in state["turns"]] == [0, 1] * 3
    assert set(state["turns"]) == set(range(5))
    assert CHARADES.turn_time(state) == 60
    state["turn"] = 1
    assert CHARADES.turn_time(state) == 90  # the team of two gets 1.5 times the time


def test_say_turn(clock: Clock) -> None:
    state = new(4, mode="say", time=60)
    explainer = CHARADES.explainer(state)
    team = CHARADES.team_of(state, explainer)
    mate = next(seat for seat in state["teams"][team] if seat != explainer)
    other = state["teams"][1 - team][0]
    assert CHARADES.to_move(state) == [explainer]
    with pytest.raises(IllegalMove):
        CHARADES.apply(state, explainer, {"say": "hello"}, RNG)
    state = CHARADES.apply(state, explainer, {"start": True}, RNG)
    assert state["deadline"] == 1060.0
    card = state["card"]
    # The explainer and the other team see the card, the guessing team does not.
    assert CHARADES.view(state, explainer)["card"] == card
    assert CHARADES.view(state, other)["card"] == card
    assert CHARADES.view(state, mate)["card"] is None
    assert CHARADES.view(state, None)["card"] is None
    # The other team cannot guess.
    with pytest.raises(IllegalMove):
        CHARADES.apply(state, other, {"guess": card["w"]}, RNG)
    state = CHARADES.apply(state, explainer, {"say": "zzz qqq"}, RNG)
    assert state["log"][-1] == {"seat": explainer, "text": "zzz qqq"}
    state = CHARADES.apply(state, mate, {"guess": "valami más"}, RNG)
    state = CHARADES.apply(state, mate, {"guess": card["w"].upper()}, RNG)
    assert state["team_scores"][team] == 1
    assert state["card"] != card
    # A forbidden word costs a point and the card.
    card = state["card"]
    state = CHARADES.apply(state, explainer, {"say": f"nem mondhatom: {card['t'][0]}"}, RNG)
    assert state["log"][-1] == {"word": card["w"], "taboo": True}
    assert state["team_scores"][team] == 0
    # Passing costs nothing.
    card = state["card"]
    state = CHARADES.apply(state, explainer, {"pass": True}, RNG)
    assert state["team_scores"][team] == 0 and state["log"][-1]["pass"]
    # Time is up: the next team's turn.
    clock.now = 1061.0
    assert CHARADES.deadline(state) == 1060.0
    state = CHARADES.timeout(state, RNG)
    assert state["phase"] == "ready" and state["turn"] == 1
    assert CHARADES.team_of(state, CHARADES.explainer(state)) == 1 - team
    history = state["history"][-1]
    assert len(history["found"]) == 1 and len(history["missed"]) == 3


def test_act_and_draw(clock: Clock) -> None:
    state = new(4, mode="act")
    explainer = CHARADES.explainer(state)
    state = CHARADES.apply(state, explainer, {"start": True}, RNG)
    assert CHARADES.to_move(state) == [explainer]
    state = CHARADES.apply(state, explainer, {"got": True}, RNG)
    assert state["team_scores"][CHARADES.team_of(state, explainer)] == 1
    with pytest.raises(IllegalMove):
        CHARADES.apply(state, explainer, {"say": "nope"}, RNG)

    state = new(4, mode="draw")
    explainer = CHARADES.explainer(state)
    state = CHARADES.apply(state, explainer, {"start": True}, RNG)
    stroke = {"c": 0, "w": 6, "p": [10, 10, 20, 20], "n": True}
    state = CHARADES.apply(state, explainer, {"stroke": stroke, "e": state["epoch"]}, RNG)
    assert len(state["strokes"]) == 1
    state = CHARADES.apply(state, explainer, {"pass": True}, RNG)
    assert state["strokes"] == []  # a new word, a blank canvas
    # A piece drawn for the previous word is dropped.
    state = CHARADES.apply(state, explainer, {"stroke": stroke, "e": state["epoch"] - 1}, RNG)
    assert state["strokes"] == []
    with pytest.raises(IllegalMove):
        CHARADES.apply(state, explainer, {"got": True}, RNG)


def test_mix_uses_every_way(clock: Clock) -> None:
    state = new(4, mode="mix", laps=2)
    ways = set()
    for _ in range(3):
        ways.add(state["how"])
        state = CHARADES.apply(state, 0, {"skip": True}, RNG)
    assert ways == {"say", "draw", "act"}


def test_three_players_each_for_themselves(clock: Clock) -> None:
    state = new(3, mode="say", laps=1)
    assert state["teams"] is None and len(state["turns"]) == 3
    explainer = CHARADES.explainer(state)
    guesser = next(seat for seat in range(3) if seat != explainer)
    state = CHARADES.apply(state, explainer, {"start": True}, RNG)
    assert CHARADES.view(state, guesser)["card"] is None
    state = CHARADES.apply(state, guesser, {"guess": state["card"]["w"]}, RNG)
    assert state["scores"][guesser] == 1 and state["scores"][explainer] == 1
    for _ in range(3):
        state = CHARADES.apply(state, 0, {"skip": True}, RNG)
    assert state["result"] is not None


def test_end_and_drop(clock: Clock) -> None:
    state = new(4, mode="act", laps=1)
    explainer = CHARADES.explainer(state)
    team = CHARADES.team_of(state, explainer)
    state = CHARADES.apply(state, explainer, {"start": True}, RNG)
    state = CHARADES.apply(state, explainer, {"got": True}, RNG)
    for _ in range(4):
        state = CHARADES.apply(state, 0, {"skip": True}, RNG)
    assert state["result"]["winners"] == state["teams"][team]
    # A team that is left with nobody ends the game.
    state = new(4, mode="act")
    b = state["teams"][1]
    state = CHARADES.drop(state, b[0], RNG)
    assert state["result"] is None
    state = CHARADES.drop(state, b[1], RNG)
    assert state["result"] is not None
