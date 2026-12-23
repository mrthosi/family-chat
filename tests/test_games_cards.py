"""Unit tests of the Hungarian card games (no Home Assistant needed)."""

from __future__ import annotations

from collections import Counter
from itertools import chain
import json
import random

import pytest

from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.cards import pack
from custom_components.family_chat.games.makao import RULES as MAKAO
from custom_components.family_chat.games.zsir import RULES as ZSIR

RNG = random.Random(4)


def _makao(hands: list[list[str]], top: str, talon: list[str] | None = None) -> dict:
    state = MAKAO.new_state(len(hands), {}, RNG)
    state.update(order=list(range(len(hands))), hands=hands, top=top, suit=top[0], pile=[])
    state["talon"] = ["b8", "b9", "l8", "l9", "a8", "a9", "bT"] if talon is None else talon
    return state


def test_pack() -> None:
    assert len(set(pack())) == 32
    assert set(Counter(pack(2)).values()) == {2}


@pytest.mark.parametrize("players", [2, 3, 4, 5, 6])
def test_makao_deal(players: int) -> None:
    for seed in range(20):
        state = MAKAO.new_state(players, {}, random.Random(seed))
        cards = [*chain(*state["hands"]), *state["talon"], state["top"]]
        assert sorted(cards) == sorted(pack(2 if players >= 5 else 1))
        assert [len(hand) for hand in state["hands"]] == [5] * players
        assert state["top"][1] not in "7AO"


def test_makao_suit_or_rank() -> None:
    state = _makao([["h9", "bK", "lU", "aO"], ["h8", "h9"]], "hK")
    assert MAKAO.view(state, 0)["playable"] == ["aO", "bK", "h9"]
    with pytest.raises(IllegalMove):
        MAKAO.apply(state, 0, {"card": "lU"}, RNG)
    with pytest.raises(IllegalMove):
        MAKAO.apply(state, 0, {"card": "h8"}, RNG)  # the other player's card
    state = MAKAO.apply(state, 0, {"card": "bK"}, RNG)
    assert state["top"] == "bK"
    assert MAKAO.to_move(state) == [1]


def test_makao_drawing_ends_the_turn() -> None:
    state = MAKAO.apply(_makao([["l8", "l9"], ["h8", "h9"]], "hK"), 0, {"draw": True}, RNG)
    assert len(state["hands"][0]) == 3
    assert MAKAO.to_move(state) == [1]


def test_makao_sevens_add_up() -> None:
    state = _makao([["h7", "l8", "l9"], ["b7", "hO", "hA"], ["h8", "h9"]], "hK")
    state = MAKAO.apply(state, 0, {"card": "h7"}, RNG)
    assert MAKAO.view(state, 1)["playable"] == ["b7"]  # neither an over nor the suit
    state = MAKAO.apply(state, 1, {"card": "b7"}, RNG)
    assert state["penalty"] == 4
    state = MAKAO.apply(state, 2, {"draw": True}, RNG)
    assert len(state["hands"][2]) == 6
    assert state["penalty"] == 0
    assert MAKAO.to_move(state) == [0]


def test_makao_ace_skips_unless_answered() -> None:
    state = _makao([["hA", "l8", "l9"], ["h8", "h9", "hT"], ["aA", "h8", "h9"]], "hK")
    state = MAKAO.apply(state, 0, {"card": "hA"}, RNG)
    assert MAKAO.to_move(state) == [2]  # seat 1 has no ace
    assert state["log"][-1] == {"seat": 1, "kind": "missed"}
    # With an ace it is a choice: pass it on ...
    state = _makao([["hA", "l8", "l9"], ["aA", "h9", "hT"], ["bK", "h8", "h9"]], "hK")
    state = MAKAO.apply(state, 0, {"card": "hA"}, RNG)
    assert MAKAO.view(state, 1)["playable"] == ["aA"]
    assert MAKAO.to_move(MAKAO.apply(state, 1, {"card": "aA"}, RNG)) == [0]
    # ... or miss the turn, without drawing.
    missed = MAKAO.apply(state, 1, {"draw": True}, RNG)
    assert MAKAO.to_move(missed) == [2]
    assert len(missed["hands"][1]) == 3


def test_makao_over_names_the_suit() -> None:
    state = _makao([["aO", "l8", "l9"], ["h8", "bT", "a9"]], "hK")
    for suit in (None, "", "x", "hb"):
        with pytest.raises(IllegalMove):
            MAKAO.apply(state, 0, {"card": "aO", "suit": suit}, RNG)
    state = MAKAO.apply(state, 0, {"card": "aO", "suit": "b"}, RNG)
    assert MAKAO.view(state, 1)["playable"] == ["bT"]


def test_makao_call() -> None:
    state = _makao([["h8", "l9"], ["h9", "hT"]], "hK")
    called = MAKAO.apply(state, 0, {"card": "h8", "call": True}, RNG)
    assert called["hands"][0] == ["l9"]
    forgot = MAKAO.apply(state, 0, {"card": "h8"}, RNG)
    assert len(forgot["hands"][0]) == 6
    assert forgot["log"][-1] == {"seat": 0, "kind": "forgot", "n": 5}


def test_makao_last_card_wins() -> None:
    state = MAKAO.apply(_makao([["h7"], ["b7", "hT"]], "hK"), 0, {"card": "h7"}, RNG)
    assert state["result"] == {"winner": 0, "reason": "cards_out"}


def test_makao_talon_is_reshuffled() -> None:
    state = _makao([["l8", "l9"], ["h8", "h9"]], "hK", talon=[])
    state["pile"] = ["bT", "bU"]
    state = MAKAO.apply(state, 0, {"draw": True}, RNG)
    assert len(state["talon"]) == 1
    assert state["pile"] == []
    assert state["top"] == "hK"


def test_makao_ends_when_nothing_can_be_drawn() -> None:
    state = _makao([["l8", "l9"], ["b8", "b9", "bT"]], "hK", talon=[])
    state = MAKAO.apply(state, 0, {"draw": True}, RNG)
    state = MAKAO.apply(state, 1, {"draw": True}, RNG)
    assert state["result"] == {"winner": 0, "reason": "stuck"}


def test_makao_quit_and_skip() -> None:
    state = _makao([["h8", "l9"], ["h9", "hT"], ["bK", "bU"]], "hK")
    state = MAKAO.drop(state, 0, RNG)
    assert MAKAO.to_move(state) == [1]
    assert state["talon"][:2] == ["h8", "l9"]
    state = MAKAO.apply(state, 0, {"skip": True}, RNG)
    assert MAKAO.to_move(state) == [2]
    state = MAKAO.drop(state, 1, RNG)
    assert state["result"] == {"winner": 2, "reason": "resigned"}


def _zsir(hands: list[list[str]], talon: list[str] | None = None) -> dict:
    state = ZSIR.new_state(len(hands), {}, RNG)
    order = list(range(len(hands)))
    teams = [[0, 2], [1, 3]] if len(hands) == 4 else [[seat] for seat in order]
    state.update(order=order, teams=teams, leader=0, hands=hands, talon=talon or [])
    return state


def _cards(state: dict, *moves: tuple[int, str]) -> dict:
    for seat, card in moves:
        state = ZSIR.apply(state, seat, {"card": card}, RNG)
    return state


@pytest.mark.parametrize(("players", "cards"), [(2, 32), (3, 30), (4, 32), (5, 60)])
def test_zsir_deal(players: int, cards: int) -> None:
    state = ZSIR.new_state(players, {}, RNG)
    dealt = [*chain(*state["hands"]), *state["talon"]]
    assert len(dealt) == cards
    assert len(state["talon"]) % players == 0
    packs = 2 if players == 5 else 1
    assert max(Counter(dealt).values()) == packs
    assert sum(card[1] == "8" for card in dealt) == {2: 4, 3: 2, 4: 4, 5: 4}[players]
    assert sum(card[1] in "AT" for card in dealt) == 8 * packs


def test_zsir_last_equal_card_or_seven_takes() -> None:
    state = _cards(_zsir([["hK", "h8"], ["bA", "b8"], ["bK", "b9"]]), (0, "hK"), (1, "bA"), (2, "bK"))
    assert state["last"]["seat"] == 2
    assert state["scores"] == [0, 0, 10]
    assert ZSIR.to_move(state) == [2]
    state = _cards(_zsir([["hK", "h8"], ["b7", "b8"], ["bA", "b9"]]), (0, "hK"), (1, "b7"), (2, "bA"))
    assert state["last"]["seat"] == 1


def test_zsir_leader_goes_on_or_lets_go() -> None:
    state = _cards(_zsir([["hT", "h7", "h8"], ["bT", "b8", "b9"]]), (0, "hT"), (1, "bT"))
    assert ZSIR.to_move(state) == [0]
    assert ZSIR.view(state, 0)["playable"] == ["h7"]
    with pytest.raises(IllegalMove):
        ZSIR.apply(state, 0, {"card": "h8"}, RNG)
    let_go = ZSIR.apply(state, 0, {"stop": True}, RNG)
    assert let_go["scores"] == [0, 20]
    assert ZSIR.to_move(let_go) == [1]
    state = _cards(state, (0, "h7"), (1, "b8"))
    assert state["scores"] == [20, 0]
    with pytest.raises(IllegalMove):
        ZSIR.apply(state, 0, {"stop": True}, RNG)


def test_zsir_partner_winning_ends_the_trick() -> None:
    state = _zsir([["hK", "h7"], ["bA", "b8"], ["bK", "b9"], ["aT", "a8"]])
    state = _cards(state, (0, "hK"), (1, "bA"), (2, "bK"), (3, "aT"))
    assert not state["asking"]
    assert state["scores"] == [20, 0]
    assert ZSIR.to_move(state) == [2]


def test_zsir_hands_are_filled_up() -> None:
    state = _zsir([["hK", "h8", "h9", "hU"], ["bK", "b8", "b9", "bU"]], ["l8", "l9", "a8", "a9"])
    state = _cards(state, (0, "hK"), (1, "bK"))
    assert [len(hand) for hand in state["hands"]] == [4, 4]
    assert state["hands"][1][-1] == "a9"  # the winner draws first
    assert len(state["talon"]) == 2


def test_zsir_tie_goes_to_the_last_trick() -> None:
    state = _zsir([["hK"], ["bK"]])
    state["scores"] = [40, 40]
    assert _cards(state, (0, "hK"), (1, "bK"))["result"] == {
        "winner": 1,
        "reason": "last_trick",
        "winners": [1],
    }


def test_zsir_tie_without_the_last_trick_is_a_draw() -> None:
    state = _zsir([["hK"], ["bK"], ["l8"], ["l9"], ["a9"]])
    state["scores"] = [60, 40, 60, 0, 0]
    state = _cards(state, (0, "hK"), (1, "bK"), (2, "l8"), (3, "l9"), (4, "a9"))
    assert state["result"] == {"winner": None, "reason": "score"}


def test_zsir_quit() -> None:
    # The cards of who quits are played for them, until only one side is left.
    state = ZSIR.new_state(4, {}, RNG)
    one = state["teams"][0][0]
    state = ZSIR.drop(state, one, RNG)
    assert state["result"] is None
    while ZSIR.outcome(state) is None:
        seat = ZSIR.to_move(state)[0]
        assert seat != one
        state = ZSIR.apply(state, seat, {"card": ZSIR.view(state, seat)["playable"][0]}, RNG)
    assert sum(state["scores"]) == 80
    state = ZSIR.new_state(4, {}, RNG)
    for seat in state["teams"][0]:
        state = ZSIR.drop(state, seat, RNG)
    assert state["result"]["reason"] == "resigned"


@pytest.mark.parametrize(
    ("rules", "players"), [(MAKAO, 2), (MAKAO, 4), (MAKAO, 6), (ZSIR, 2), (ZSIR, 3), (ZSIR, 4), (ZSIR, 5)]
)
def test_random_games(rules, players: int) -> None:
    """Random play keeps every card in the game, hides hands, and ends."""
    for seed in range(15):
        rng = random.Random(seed)
        state = rules.new_state(players, {}, rng)
        for _ in range(3000):
            if rules.outcome(state):
                break
            seat = rules.to_move(state)[0]
            for watcher in (None, *range(players)):
                view = rules.view(state, watcher)
                assert "hands" not in view
                assert isinstance(view["talon"], int)
                assert sorted(view["hand"]) == ([] if watcher is None else sorted(state["hands"][watcher]))
            cards = rules.view(state, seat)["playable"]
            draw = {"draw": True} if rules is MAKAO else {"stop": True}
            move = {"card": rng.choice(cards), "suit": rng.choice("hbla"), "call": True} if cards else draw
            state = json.loads(json.dumps(rules.apply(state, seat, move, rng)))
            if rules is MAKAO:
                held = [*chain(*state["hands"]), *state["talon"], *state["pile"], state["top"]]
                assert sorted(held) == sorted(pack(2 if players >= 5 else 1))
        assert rules.outcome(state)
        if rules is ZSIR:
            assert sum(state["scores"]) == (160 if players == 5 else 80)
