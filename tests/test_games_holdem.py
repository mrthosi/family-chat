"""Unit tests of Texas Hold'em (no Home Assistant needed)."""

from __future__ import annotations

import json
import random

import pytest

from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.holdem import CATEGORIES, CHIPS, RULES, best_five, strength

RNG = random.Random(52)
CALL = {"call": True}
FOLD = {"fold": True}


def _state(
    hands: list[str], board: str = "", chips: list[int] | None = None, deals: int = 10, button: int = 0
) -> dict:
    """Return a new game whose first deal has the given cards ("sA hK") and chips."""
    state = RULES.new_state(len(hands), {"deals": deals}, RNG)
    state["deal"] = 0
    state["button"] = button
    if chips:
        state["chips"] = list(chips)
    else:
        state["chips"] = [CHIPS] * len(hands)
    RULES._new_deal(state, RNG)
    state["hands"] = [hand.split() for hand in hands]
    state["deck"] = state["deck"][:10] + board.split()[::-1]
    return state


def _play(state: dict, *moves: tuple[int, dict]) -> dict:
    for seat, move in moves:
        assert RULES.to_move(state) == [seat]
        state = RULES.apply(state, seat, move, RNG)
    return state


def _change(state: dict) -> dict[int, int]:
    return {entry["seat"]: entry["change"] for entry in state["last"]["results"]}


@pytest.mark.parametrize(
    ("cards", "category", "rest"),
    [
        ("sA sK sQ sJ sT h2 d3", "royal", (14,)),
        ("sA s2 s3 s4 s5 hK dK", "straight_flush", (5,)),
        ("s9 h9 d9 c9 sK hK dK", "four", (9, 13)),
        ("s9 h9 d9 cK sK h2 d2", "full", (9, 13)),
        ("s9 h9 d9 cK sK hK d2", "full", (13, 9)),
        ("sA s9 s7 s4 s2 hA dA", "flush", (14, 9, 7, 4, 2)),
        ("sA h2 d3 c4 s5 hK dK", "straight", (5,)),
        ("sT hJ dQ cK sA hA dA", "straight", (14,)),
        ("s9 h9 d9 cK s4 h3 d2", "three", (9, 13, 4)),
        ("s9 h9 dK cK s4 h4 dA", "two_pair", (13, 9, 14)),
        ("s9 h9 dK cQ s4 h3 d2", "pair", (9, 13, 12, 4)),
        ("s9 h8 dK cQ s4 h3 d2", "high", (13, 12, 9, 8, 4)),
        ("sQ hK dA c2 s3 h8 d9", "high", (14, 13, 12, 9, 8)),  # no straight around the ace
    ],
)
def test_strength(cards: str, category: str, rest: tuple[int, ...]) -> None:
    power = strength(cards.split())
    assert (CATEGORIES[power[0]], power[1:]) == (category, rest)
    assert strength(best_five(cards.split())) == power


def test_strength_matches_the_best_of_all_fives() -> None:
    from custom_components.family_chat.games.french import pack

    rng = random.Random(1)
    for _ in range(1500):
        cards = rng.sample(pack(), 7)
        assert strength(best_five(cards)) == strength(cards)


def test_blinds_and_order_with_three_players() -> None:
    state = _state(["sA sK", "h2 h3", "d7 d8"])
    assert state["bets"] == [0, 10, 20]
    state = _play(state, (0, CALL), (1, CALL))
    assert RULES.to_move(state) == [2]  # the big blind may still raise
    state = _play(state, (2, CALL))
    assert (state["street"], len(state["board"]), state["bets"]) == (1, 3, [0, 0, 0])
    _play(state, (1, CALL), (2, CALL), (0, CALL), (1, CALL))


def test_heads_up_the_dealer_posts_the_small_blind_and_acts_first() -> None:
    state = _state(["sA sK", "h2 h3"])
    assert state["bets"] == [10, 20]
    state = _play(state, (0, CALL), (1, CALL))
    assert state["street"] == 1
    assert RULES.to_move(state) == [1]


def test_everyone_folds_and_the_cards_stay_secret() -> None:
    state = _play(_state(["sA sK", "h2 h3", "d7 d8"]), (0, {"raise": 60}), (1, FOLD), (2, FOLD))
    assert _change(state) == {0: 30, 1: -10, 2: -20}
    assert all(entry["hand"] is None for entry in state["last"]["results"])
    assert state["last"]["pot"] == 50  # the unmatched part of the raise went back
    assert (state["deal"], state["button"]) == (2, 1)


def test_showdown() -> None:
    state = _state(["sA sK", "h2 h3"], "sQ sJ sT h4 h5")
    state = _play(state, (0, CALL), (1, CALL))
    state = _play(state, (1, CALL), (0, {"raise": 100}), (1, CALL))
    state = _play(state, (1, CALL), (0, CALL), (1, CALL), (0, CALL))
    assert _change(state) == {0: 120, 1: -120}
    assert [entry["rank"] for entry in state["last"]["results"]] == ["royal", "high"]
    assert state["last"]["board"] == ["sQ", "sJ", "sT", "h4", "h5"]


def test_the_board_wins_for_both_and_odd_chips_go_after_the_dealer() -> None:
    state = _state(["h2 d3", "c2 h3", "d7 d8"], "sA sK sQ sJ sT")
    state = _play(state, (0, CALL), (1, CALL), (2, {"raise": 50}), (0, CALL), (1, CALL))
    state = _play(state, (1, CALL), (2, {"raise": 20}), (0, CALL), (1, FOLD))
    state = _play(state, (2, CALL), (0, CALL), (2, CALL), (0, CALL))
    # 190 in the pot: seat 2 comes first after the dealer (seat 0).
    assert _change(state) == {0: 20, 1: -50, 2: 30}


def test_minimum_raise() -> None:
    state = _state(["sA sK", "h2 h3", "d7 d8"])
    for wrong in (30, 45, CHIPS + 10, True, None):
        with pytest.raises(IllegalMove):
            RULES.apply(state, 0, {"raise": wrong}, RNG)
    state = _play(state, (0, {"raise": 80}))  # 60 more
    with pytest.raises(IllegalMove):
        RULES.apply(state, 1, {"raise": 130}, RNG)
    state = _play(state, (1, {"raise": 140}))
    assert RULES.view(state, 2)["raise_from"] == 200


def test_a_short_all_in_does_not_reopen_the_betting() -> None:
    state = _state(["sA sK", "h2 h3", "d7 d8"], chips=[1000, 1000, 130])
    state = _play(state, (0, {"raise": 100}), (1, CALL), (2, {"raise": 130}))
    view = RULES.view(state, 0)
    assert (view["to_call"], view["can_raise"]) == (30, False)
    with pytest.raises(IllegalMove):
        RULES.apply(state, 0, {"raise": 500}, RNG)
    state = _play(state, (0, CALL), (1, CALL))
    assert state["street"] == 1
    assert RULES.view(state, 1)["can_raise"]


def test_side_pots() -> None:
    # The shortest stack has the best cards, the longest the worst.
    state = _state(["sA hA", "sK hK", "s2 h7"], "d3 d4 c9 cJ dQ", chips=[100, 300, 1000])
    state = _play(state, (0, {"raise": 100}), (1, {"raise": 300}), (2, CALL))
    assert _change(state) == {0: 200, 1: 100, 2: -300}
    assert state["last"]["pot"] == 700
    assert sum(state["chips"]) + sum(state["put"]) == 1400


def test_all_in_deals_the_rest_and_the_last_one_with_chips_wins() -> None:
    state = _state(["sA hA", "sK hK"], "d3 d4 c9 cJ dQ")
    state = _play(state, (0, {"raise": CHIPS}), (1, CALL))
    assert state["result"] == {"winner": 0, "reason": "chips"}
    assert state["chips"] == [2 * CHIPS, 0]
    assert RULES.to_move(state) == []


def test_a_blind_that_is_all_in_is_not_asked_again() -> None:
    # The big blind has only 10 chips; the small blind has already matched them.
    state = _state(["sA hA", "sK hK"], chips=[500, 10])
    assert state["last"]["pot"] == 20
    assert len(state["last"]["board"]) == 5


def test_a_broke_player_is_left_out_and_blinds_double() -> None:
    state = _state(["sA hA", "sK hK", "s2 h7"], "d3 d4 c9 cJ dQ", chips=[1000, 1000, 100])
    state = _play(state, (0, {"raise": 100}), (1, FOLD), (2, CALL))
    assert state["chips"][2] == 0
    assert state["hands"][2] == []
    for _ in range(4):
        state = RULES.apply(state, RULES.to_move(state)[0], FOLD, RNG)
    assert (state["deal"], state["blind"]) == (6, 40)
    assert 2 not in RULES.to_move(state)


def test_most_chips_win_after_the_last_deal() -> None:
    state = _state(["sA hA", "sK hK"])
    for _ in range(9):
        state = RULES.apply(state, RULES.to_move(state)[0], FOLD, RNG)
    assert state["result"] is None
    state = _play(state, (1, {"raise": 200}), (0, FOLD))
    assert state["result"] == {"winner": 1, "reason": "score"}


def test_the_host_skips_an_absent_player() -> None:
    state = _state(["sA hA", "sK hK", "s2 h7"], button=1)
    assert RULES.to_move(state) == [1]
    state = RULES.apply(state, 0, {"skip": True}, RNG)
    assert state["folded"] == [1]  # there was a bet to call
    state = _play(state, (2, CALL), (0, CALL))
    state = RULES.apply(state, 0, {"skip": True}, RNG)
    assert state["did"][2] == "check"
    with pytest.raises(IllegalMove):
        RULES.apply(state, 1, {"skip": True}, RNG)


def test_quitting() -> None:
    state = _state(["sA hA", "sK hK", "s2 h7"])
    state = _play(state, (0, {"raise": 300}))
    dropped = RULES.drop(state, 0, RNG)  # the bet stays in the pot, nobody has to match it
    assert RULES.view(dropped, 1)["to_call"] == 10
    dropped = _play(dropped, (1, FOLD))
    assert _change(dropped) == {0: -300, 1: -10, 2: 310}
    assert dropped["hands"][0] == []
    waiting = RULES.drop(state, 2, RNG)
    assert RULES.to_move(waiting) == [1]
    over = RULES.drop(waiting, 1, RNG)
    assert over["result"] == {"winner": 0, "reason": "resigned"}


def test_view_hides_the_cards_of_others() -> None:
    state = _state(["sA hA", "sK hK", "s2 h7"])
    for seat in (0, 1, 2, None):
        view = RULES.view(state, seat)
        assert not {"hands", "deck"} & view.keys()
        text = json.dumps(view)
        for other, hand in enumerate(state["hands"]):
            assert all((card in text) == (other == seat) for card in hand)


@pytest.mark.parametrize("seed", range(60))
def test_random_games_keep_every_chip(seed: int) -> None:
    rng = random.Random(seed)
    players = rng.randint(2, 10)
    state = RULES.new_state(players, {"deals": rng.choice([10, 20, 0])}, rng)
    for _ in range(5000):
        if state["result"]:
            break
        seat = RULES.to_move(state)[0]
        view = RULES.view(state, seat)
        assert state["chips"][seat] > 0
        if view["can_raise"] and rng.random() < 0.3:
            top = view["raise_to"] if rng.random() < 0.2 else min(view["raise_from"] + 40, view["raise_to"])
            move = {"raise": top}
        else:
            move = FOLD if view["to_call"] and rng.random() < 0.3 else CALL
        if rng.random() < 0.004 and len(state["left"]) < players:
            quitter = rng.choice(RULES.active_seats(state, list(range(players))))
            state = RULES.drop(state, quitter, rng)
        else:
            state = RULES.apply(state, seat, move, rng)
        pot = 0 if state["result"] else sum(state["put"])
        if (state["result"] or {}).get("reason") != "resigned":
            assert sum(state["chips"]) + pot == players * CHIPS
        assert all(chips >= 0 and chips % 10 == 0 for chips in state["chips"])
    assert state["result"]
