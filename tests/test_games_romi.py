"""Römi: melds, the 51 opening, the discard pile, scoring, and the bot."""

from __future__ import annotations

from collections import Counter
import random
from typing import Any

import pytest

from custom_components.family_chat.games.base import IllegalMove, State
from custom_components.family_chat.games.bots.romi import BOT, best_melds
from custom_components.family_chat.games.french import pack
from custom_components.family_chat.games.romi import RULES, as_meld

RNG = random.Random(5)


def cards(text: str) -> list[str]:
    return text.split()


def game(players: int = 2, deals: int = 1) -> State:
    """Return a game in which seat 0 starts, then the others in order."""
    state = RULES.new_state(players, {"deals": deals}, random.Random(1))
    # Turn the drawn order around so that the seats sit in order.
    names = {seat: index for index, seat in enumerate(state["order"])}
    hands = [[] for _ in range(players)]
    for seat, hand in enumerate(state["hands"]):
        hands[names[seat]] = hand
    return {**state, "order": list(range(players)), "hands": hands}


def turn(hand: str, **extra: Any) -> State:
    """Return a two-player position in which seat 0 has drawn already."""
    state = game()
    state["hands"] = [cards(hand), cards("s2 s4 s6")]
    return {**state, "drawn": None, **extra}


def test_the_deal() -> None:
    for players, packs in ((2, 2), (4, 2), (5, 3), (6, 3)):
        state = game(players)
        assert [len(hand) for hand in state["hands"]] == [15] + [14] * (players - 1)
        assert len(state["stock"]) == 52 * packs - 14 * players - 1
        # The starter discards without drawing.
        with pytest.raises(IllegalMove, match="already drawn"):
            RULES.apply(state, 0, {"draw": True}, RNG)
        after = RULES.apply(state, 0, {"discard": state["hands"][0][0]}, RNG)
        assert after["phase"] == "draw"
        assert RULES.to_move(after) == [1]


@pytest.mark.parametrize(
    ("text", "points"),
    [
        ("h5 h7 h6", 18),
        ("hA h2 h3", 6),
        ("hQ hA hK", 31),
        ("sA hA dA", 33),
        ("sT hT dT cT", 40),
        ("hK hA h2", None),
        ("h5 h6", None),
        ("h5 h6 h8", None),
        ("h5 h6 s7", None),
        ("h9 h9 s9", None),
        ("h9 s9 d9 c9 c9", None),
        ("xx yy zz", None),
    ],
)
def test_melds(text: str, points: int | None) -> None:
    meld = as_meld(cards(text))
    assert (None if meld is None else meld[1]) == points


def test_the_first_melds_need_51_points() -> None:
    state = turn("hT hJ hQ s7 d7 c7 c2 c3")
    with pytest.raises(IllegalMove, match="at least 51"):
        RULES.apply(state, 0, {"melds": [cards("hT hJ hQ")], "discard": "c2"}, RNG)
    move = {"melds": [cards("hQ hT hJ"), cards("s7 d7 c7")], "discard": "c2"}
    after = RULES.apply(state, 0, move, RNG)
    assert after["opened"] == [True, False]
    assert after["melds"][0] == {"seat": 0, "cards": cards("hT hJ hQ")}
    assert after["hands"][0] == ["c3"]
    assert state["melds"] == []  # the old state is untouched


def test_adding_to_melds() -> None:
    table = [{"seat": 1, "cards": cards("h5 h6 h7")}, {"seat": 1, "cards": cards("s9 d9 c9")}]
    state = turn("h4 h8 h9 cK c2", melds=table)
    adds = [{"meld": 0, "cards": cards("h8 h4")}, {"meld": 1, "cards": ["h9"]}]
    with pytest.raises(IllegalMove, match="before adding"):
        RULES.apply(state, 0, {"adds": adds, "discard": "cK"}, RNG)
    state["opened"] = [True, True]
    after = RULES.apply(state, 0, {"adds": adds, "discard": "cK"}, RNG)
    assert after["melds"][0]["cards"] == cards("h4 h5 h6 h7 h8")
    assert len(after["melds"][1]["cards"]) == 4
    assert after["hands"][0] == ["c2"]
    with pytest.raises(IllegalMove, match="do not fit"):
        RULES.apply(state, 0, {"adds": [{"meld": 1, "cards": ["cK"]}], "discard": "c2"}, RNG)


def test_the_discard_has_to_be_put_down() -> None:
    state = turn("h5 h6 cK c2", pile=cards("d3 h7"), phase="draw", opened=[True, True])
    with pytest.raises(IllegalMove, match="only to put it down"):
        RULES.apply(state, 0, {"take": True, "discard": "cK"}, RNG)
    with pytest.raises(IllegalMove, match="draw a card"):
        RULES.apply(state, 0, {"discard": "cK"}, RNG)
    after = RULES.apply(state, 0, {"take": True, "melds": [cards("h5 h6 h7")], "discard": "cK"}, RNG)
    assert after["pile"] == cards("d3 cK")
    # It counts towards the opening.
    state = turn("hT hJ dK sK cK c2", pile=["hQ"], phase="draw")
    move = {"take": True, "melds": [cards("hT hJ hQ"), cards("dK sK cK")], "discard": "c2"}
    assert RULES.apply(state, 0, move, RNG)["result"]["winner"] == 0
    # A drawn card rules it out.
    drawn = RULES.apply(turn("h5", pile=["hQ"], phase="draw"), 0, {"draw": True}, RNG)
    with pytest.raises(IllegalMove, match="cannot take"):
        RULES.apply(drawn, 0, {"take": True, "discard": "h5"}, RNG)


@pytest.mark.parametrize(
    "move",
    [
        {"discard": "s8"},
        {"melds": "h5", "discard": "cK"},
        {"melds": [[1, 2, 3]], "discard": "cK"},
        {"melds": [cards("h5 h6 h7"), cards("h5 h6 h7")], "discard": "cK"},
        {"adds": [{"meld": 0, "cards": ["cK"]}], "discard": "h5"},
        {"adds": ["x"], "discard": "h5"},
        {"melds": [cards("h5 h6 h7")]},
        {},
    ],
)
def test_bad_moves(move: dict[str, Any]) -> None:
    state = turn("h5 h6 h7 cK", opened=[True, True])
    with pytest.raises(IllegalMove):
        RULES.apply(state, 0, move, RNG)


def test_a_card_must_be_left_to_discard() -> None:
    state = turn("h5 h6 h7", opened=[True, True])
    with pytest.raises(IllegalMove, match="keep a card"):
        RULES.apply(state, 0, {"melds": [cards("h5 h6 h7")], "discard": "h5"}, RNG)


def test_penalty_points() -> None:
    state = {**game(3, deals=3), "opened": [True, True, False], "phase": "play"}
    state["hands"] = [["c2"], cards("sA hK d4"), cards("s2")]
    after = RULES.apply(state, 0, {"discard": "c2"}, RNG)
    assert after["scores"] == [0, 25, 100]
    assert after["last"]["winner"] == 0
    # The next player starts the next deal.
    assert after["deal"] == 2
    assert RULES.to_move(after) == [1]
    assert [len(hand) for hand in after["hands"]] == [14, 15, 14]
    # Everything in one turn: double.
    state["opened"] = [False, True, False]
    state["hands"][0] = cards("hT hJ hQ sK dK cK c2")
    move = {"melds": [cards("hT hJ hQ"), cards("sK dK cK")], "discard": "c2"}
    assert RULES.apply(state, 0, move, RNG)["scores"] == [0, 50, 200]


def test_fewest_points_win() -> None:
    state = {**game(3), "opened": [True] * 3, "scores": [90, 10, 20]}
    state["hands"] = [["c2"], ["sA"], ["s2"]]
    after = RULES.apply(state, 0, {"discard": "c2"}, RNG)
    assert after["scores"] == [90, 21, 22]
    assert after["result"] == {"winner": 1, "reason": "penalty"}


def test_the_discards_become_the_stock() -> None:
    state = turn("c2", phase="draw", stock=[], pile=cards("h2 h3 h4"))
    after = RULES.apply(state, 0, {"draw": True}, RNG)
    assert after["pile"] == ["h4"]
    assert Counter([*after["hands"][0], *after["stock"]]) == Counter(cards("c2 h2 h3"))
    # The second time the deal ends without a winner.
    after["stock"], after["phase"] = [], "draw"
    after["hands"], after["opened"] = [["c2"], cards("sA s5")], [False, True]
    ended = RULES.apply(after, 0, {"draw": True}, RNG)
    assert ended["last"]["winner"] is None
    assert ended["scores"] == [100, 16]
    assert ended["result"] == {"winner": 1, "reason": "penalty"}


def test_a_stuck_deal_ends() -> None:
    # Only whole sets on the table and two cards each: nobody can put anything down.
    table = [{"seat": 0, "cards": [suit + rank for suit in "shdc"]} for rank in "AKQJT4"]
    state = {**game(), "melds": table, "opened": [True, True], "phase": "draw", "log": []}
    state["hands"] = [cards("h2 d2"), cards("cQ d5")]
    rest = Counter(pack(2)) - Counter(card for meld in table for card in meld["cards"])
    state["stock"] = list((rest - Counter(cards("h2 d2 cQ d5"))).elements())
    for _ in range(1000):
        if state["result"]:
            break
        seat = RULES.to_move(state)[0]
        state = RULES.apply(state, seat, BOT.choose(RULES.view(state, seat), seat, "medium", RNG), RNG)
    assert state["result"]


def test_skip_and_quit() -> None:
    state = game(3)
    after = RULES.apply(state, 0, {"discard": state["hands"][0][0]}, RNG)
    passed = RULES.apply(after, 0, {"skip": True}, RNG)
    assert RULES.to_move(passed) == [2]
    assert len(passed["hands"][1]) == 14
    drawn = RULES.apply(after, 1, {"draw": True}, RNG)
    passed = RULES.apply(drawn, 0, {"skip": True}, RNG)
    assert passed["pile"][-1] == drawn["drawn"]
    assert len(passed["hands"][1]) == 14
    dropped = RULES.drop(drawn, 1, RNG)
    assert RULES.to_move(dropped) == [2]
    assert len(dropped["stock"]) == len(drawn["stock"]) + 15
    assert RULES.drop(dropped, 2, RNG)["result"]["winner"] == 0


def test_the_view_hides_the_cards_of_others() -> None:
    state = game(3)
    state = RULES.apply(state, 0, {"discard": state["hands"][0][0]}, RNG)
    state = RULES.apply(state, 1, {"draw": True}, RNG)
    view = RULES.view(state, 1)
    assert view["drawn"] == state["drawn"]
    assert view["counts"] == [14, 15, 14]
    for seat in (0, 2, None):
        view = RULES.view(state, seat)
        assert view["drawn"] is None
        assert not {"hands", "pile"} & view.keys()
        assert isinstance(view["stock"], int)


def test_best_melds() -> None:
    melds, points = best_melds(cards("h5 h6 h7 h8 s8 d8 c2"))
    # 5-6-7 and the eights, not the longer run on its own.
    assert points == 42
    assert sorted(map(len, melds)) == [3, 3]
    # A card always stays to discard.
    assert best_melds(cards("h5 h6 h7"))[0] == []
    assert best_melds(cards("h5 h6 h7 h8"))[1] == 21


@pytest.mark.parametrize("players", [2, 3, 5, 6])
@pytest.mark.parametrize("level", ["easy", "medium", "hard"])
def test_computer_games_end(players: int, level: str) -> None:
    rng = random.Random(players)
    state = RULES.new_state(players, {"deals": 3}, rng)
    whole = Counter(pack(3 if players >= 5 else 2))
    for _ in range(6000):
        if state["result"]:
            break
        seat = RULES.to_move(state)[0]
        state = RULES.apply(state, seat, BOT.choose(RULES.view(state, seat), seat, level, rng), rng)
        table = [card for meld in state["melds"] for card in meld["cards"]]
        held = [card for hand in state["hands"] for card in hand]
        if not state["result"]:
            assert Counter([*state["stock"], *state["pile"], *table, *held]) == whole
    assert state["result"], state["deal"]
