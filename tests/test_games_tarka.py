"""Unit tests of Tarka (no Home Assistant needed)."""

from __future__ import annotations

from collections import Counter
from itertools import chain
import json
import random

import pytest

from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.bots import LEVELS
from custom_components.family_chat.games.bots.tarka import BOT
from custom_components.family_chat.games.tarka import RULES, pack, points

RNG = random.Random(4)


def _state(hands: list[list[str]], top: str, target: int = 0, talon: list[str] | None = None) -> dict:
    state = RULES.new_state(len(hands), {"target": target}, RNG)
    state.update(order=list(range(len(hands))), turn=0, hands=hands, top=top, colour=top[0], pile=[])
    state["talon"] = ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"] if talon is None else talon
    return state


def _play(state: dict, seat: int, card: str, **extra) -> dict:
    return RULES.apply(state, seat, {"card": card, "call": True, **extra}, RNG)


def test_pack() -> None:
    cards = Counter(pack())
    assert cards.total() == 108
    assert cards["r0"] == 1
    assert cards["r9"] == cards["bD"] == 2
    assert cards["wC"] == cards["wF"] == 4
    assert points(["r7", "g0", "bS", "wF"]) == 77


@pytest.mark.parametrize("players", [2, 6, 10])
def test_deal(players: int) -> None:
    for seed in range(20):
        state = RULES.new_state(players, {"target": 0}, random.Random(seed))
        assert sorted([*chain(*state["hands"]), *state["talon"], state["top"]]) == sorted(pack())
        assert [len(hand) for hand in state["hands"]] == [7] * players
        assert state["top"][1].isdigit()


def test_colour_symbol_or_wild() -> None:
    state = _state([["r1", "g5", "b7", "wC", "wF"], ["r8", "r9"]], "r5")
    # A draw four is not allowed with a red card in the hand.
    assert RULES.view(state, 0)["playable"] == ["g5", "r1", "wC"]
    for card in ("b7", "wF", "r8"):
        with pytest.raises(IllegalMove):
            _play(state, 0, card, colour="b")
    for colour in (None, "", "x", "rg", "w"):
        with pytest.raises(IllegalMove):
            _play(state, 0, "wC", colour=colour)
    state = _play(state, 0, "wC", colour="r")
    assert RULES.to_move(state) == [1]
    assert RULES.view(state, 1)["playable"] == ["r8", "r9"]


def test_drawn_card_may_be_played() -> None:
    state = _state([["g1", "g2"], ["r8", "r9"]], "r5", talon=["b1", "r7"])
    drawn = RULES.apply(state, 0, {"draw": True}, RNG)
    assert RULES.to_move(drawn) == [0]
    assert RULES.view(drawn, 0)["playable"] == ["r7"]
    assert RULES.view(drawn, 1)["drawn"] is None
    with pytest.raises(IllegalMove):
        RULES.apply(drawn, 0, {"draw": True}, RNG)
    assert RULES.to_move(RULES.apply(drawn, 0, {"pass": True}, RNG)) == [1]
    assert _play(drawn, 0, "r7")["top"] == "r7"
    # A card that does not fit ends the turn, and nobody may pass without drawing.
    state = _state([["g1", "g2"], ["r8", "r9"]], "r5", talon=["r7", "b1"])
    assert RULES.to_move(RULES.apply(state, 0, {"draw": True}, RNG)) == [1]
    with pytest.raises(IllegalMove):
        RULES.apply(state, 0, {"pass": True}, RNG)


def test_skip_and_reverse() -> None:
    hands = [["rS", "rR", "g1"], ["r8", "r9"], ["r6", "r7"]]
    assert RULES.to_move(_play(_state(hands, "r5"), 0, "rS")) == [2]
    turned = _play(_state(hands, "r5"), 0, "rR")
    assert RULES.to_move(turned) == [2]
    assert RULES.to_move(_play(turned, 2, "r6")) == [1]
    # Between two players both give another turn.
    for card in ("rS", "rR"):
        assert RULES.to_move(_play(_state(hands[:2], "r5"), 0, card)) == [0]


def test_draw_cards_are_passed_on() -> None:
    state = _state([["rD", "g1", "g2"], ["bD", "wF", "rR"], ["r6", "r7"], ["r1", "r2"]], "r5")
    state = _play(state, 0, "rD")
    assert RULES.view(state, 1)["playable"] == ["bD"]  # neither a draw four nor a reverse
    passed = _play(state, 1, "bD")
    # Nobody after that has a draw two, so the cards are drawn at once.
    assert len(passed["hands"][2]) == 6
    assert passed["penalty"] == 0
    assert RULES.to_move(passed) == [3]
    kept = RULES.apply(state, 1, {"draw": True}, RNG)
    assert len(kept["hands"][1]) == 5
    assert RULES.to_move(kept) == [2]


def test_draw_fours_are_passed_on() -> None:
    state = _state([["wF", "g1", "g2"], ["wF", "yD", "y1"], ["g6", "g7"]], "r5")
    state = _play(state, 0, "wF", colour="y")
    assert RULES.view(state, 1)["playable"] == ["wF"]  # even with a card of the colour
    state = _play(state, 1, "wF", colour="b")
    assert len(state["hands"][2]) == 10
    assert state["colour"] == "b"
    assert RULES.to_move(state) == [0]


def test_call() -> None:
    state = _state([["r1", "g1"], ["r8", "r9"]], "r5")
    assert _play(state, 0, "r1")["hands"][0] == ["g1"]
    forgot = RULES.apply(state, 0, {"card": "r1"}, RNG)
    assert len(forgot["hands"][0]) == 3
    assert forgot["log"][-1] == {"seat": 0, "kind": "forgot", "n": 2}


def test_last_card_wins_without_a_matching_reverse() -> None:
    state = _play(_state([["r1"], ["bR", "r9"], ["rR", "r2"]], "r5"), 0, "r1")
    assert state["result"] == {"winner": 0, "reason": "cards_out"}


def test_call_back() -> None:
    state = _play(_state([["r1"], ["rR", "r9", "g3"], ["r2", "r3"]], "r5", talon=["b3", "b1", "b2"]), 0, "r1")
    assert state["result"] is None
    assert RULES.to_move(state) == [1]
    assert RULES.view(state, 1)["playable"] == ["rR"]
    with pytest.raises(IllegalMove):
        _play(state, 1, "r9")
    with pytest.raises(IllegalMove):
        RULES.apply(state, 1, {"draw": True}, RNG)
    assert RULES.apply(state, 1, {"pass": True}, RNG)["result"]["winner"] == 0
    back = _play(state, 1, "rR")
    assert back["hands"][0] == ["b2", "b1"]
    assert back["out"] is None
    # It is their turn again, and play goes the other way.
    assert RULES.to_move(back) == [0]
    assert RULES.to_move(RULES.apply(back, 0, {"draw": True}, RNG)) == [2]


def test_call_back_voids_the_draw_cards() -> None:
    state = _play(_state([["rD"], ["rR", "r9", "g3"], ["r2", "r3"]], "r5"), 0, "rD")
    won = RULES.apply(state, 1, {"pass": True}, RNG)
    assert won["result"]["winner"] == 0
    assert len(won["hands"][1]) == 5
    back = _play(state, 1, "rR")
    assert len(back["hands"][0]) == 2
    assert back["penalty"] == 0
    assert len(back["hands"][1]) == 2
    assert RULES.to_move(back) == [0]


def test_call_back_with_the_last_card_wins() -> None:
    state = _play(_state([["r1"], ["rR"]], "r5"), 0, "r1")
    assert _play(state, 1, "rR")["result"] == {"winner": 1, "reason": "cards_out"}


def test_points_until_the_target() -> None:
    state = _state([["r1"], ["b9", "wC"], ["gS", "g3"]], "r5", target=200)
    state["deal"] = 1
    again = _play(state, 0, "r1")
    assert again["scores"] == [82, 0, 0]
    assert again["last"]["winner"] == 0
    assert again["deal"] == 2
    assert [len(hand) for hand in again["hands"]] == [7, 7, 7]
    state["scores"] = [150, 0, 0]
    assert _play(state, 0, "r1")["result"] == {"winner": 0, "reason": "score"}


def test_ends_when_nothing_can_be_drawn() -> None:
    state = _state([["g1", "g2"], ["b8", "b9"]], "r5", talon=[])
    state = RULES.apply(state, 0, {"draw": True}, RNG)
    state = RULES.apply(state, 1, {"draw": True}, RNG)
    assert state["result"] == {"winner": 0, "reason": "stuck"}


def test_quit_and_skip() -> None:
    state = _state([["r1", "g1"], ["r8", "r9"], ["r6", "r7"]], "r5", talon=["b1", "r3"])
    skipped = RULES.apply(state, 0, {"skip": True}, RNG)
    assert RULES.to_move(skipped) == [1]  # the card drawn fits but is not played
    assert skipped["drawn"] is None
    state = RULES.drop(state, 0, RNG)
    assert RULES.to_move(state) == [1]
    assert state["talon"][:2] == ["r1", "g1"]
    assert RULES.drop(state, 1, RNG)["result"] == {"winner": 2, "reason": "resigned"}


def test_quit_while_a_call_back_is_possible() -> None:
    state = _play(_state([["rD"], ["rR", "r9", "g3"], ["r2", "r3"]], "r5"), 0, "rD")
    assert RULES.drop(state, 1, RNG)["result"] == {"winner": 0, "reason": "cards_out"}
    gone = RULES.drop(state, 0, RNG)
    assert gone["result"] is None
    assert gone["penalty"] == 0
    assert RULES.view(gone, 1)["playable"] == ["r9", "rR"]


@pytest.mark.parametrize(("players", "target"), [(2, 0), (3, 200), (6, 0), (10, 0)])
def test_random_games(players: int, target: int) -> None:
    """Random play keeps every card in the game, hides hands, and ends."""
    for seed in range(12):
        rng = random.Random(seed)
        state = RULES.new_state(players, {"target": target}, rng)
        for _ in range(20000):
            if RULES.outcome(state):
                break
            if rng.random() < 0.02:
                state = RULES.apply(state, 0, {"skip": True}, rng)
                continue
            seat = RULES.to_move(state)[0]
            for watcher in (None, *range(players)):
                view = RULES.view(state, watcher)
                assert "hands" not in view
                assert isinstance(view["talon"], int)
                assert watcher == seat or view["drawn"] is None
            view = RULES.view(state, seat)
            move = {"pass": True} if view["drawn"] or view["out"] is not None else {"draw": True}
            if view["playable"]:
                move = {"card": rng.choice(view["playable"]), "colour": rng.choice("rygb"), "call": True}
            state = json.loads(json.dumps(RULES.apply(state, seat, move, rng)))
            held = [*chain(*state["hands"]), *state["talon"], *state["pile"], state["top"]]
            assert sorted(held) == sorted(pack())
        assert RULES.outcome(state)


def _bots_play(levels: tuple[str, str], seed: int) -> int | None:
    rng = random.Random(seed)
    state = RULES.new_state(2, {"target": 0}, rng)
    for _ in range(2000):
        if RULES.outcome(state):
            break
        seat = RULES.to_move(state)[0]
        state = RULES.apply(state, seat, BOT.choose(RULES.view(state, seat), seat, levels[seat], rng), rng)
    outcome = RULES.outcome(state)
    assert outcome
    return outcome.winner


@pytest.mark.parametrize("level", LEVELS)
def test_bot_plays_to_the_end(level: str) -> None:
    for seed in range(3):
        _bots_play((level, "medium"), seed)
