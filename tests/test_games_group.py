"""Unit tests of the group game rules (no Home Assistant needed)."""

from __future__ import annotations

import random

import pytest

from custom_components.family_chat.games import FIRST_GAMES, GAMES, enabled_games
from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.content import load
from custom_components.family_chat.games.dice import BOXES, RULES as DICE, allowed, score, total
from custom_components.family_chat.games.quiz import RULES as QUIZ, TOPICS
from custom_components.family_chat.games.whoami import RULES as WHOAMI
from custom_components.family_chat.games.wordguess import ALPHABETS, RULES as WORDGUESS

RNG = random.Random(7)


def test_enabled_games() -> None:
    assert enabled_games(None, None) == list(GAMES)
    assert enabled_games([], None) == []
    # Saved by 0.6.x (no "offered" list): the new games are switched on.
    assert enabled_games(["rps"], None) == [
        "rps",
        "quiz",
        "wordguess",
        "dice",
        "whoami",
        "sketch",
        "story",
        "teamquiz",
        "spy",
        "charades",
        "makao",
        "zsir",
        "huszonegy",
        "blackjack",
        "romi",
        "tarka",
        "holdem",
    ]
    # Saved by this version: exactly what was ticked.
    assert enabled_games(["rps", "quiz"], list(GAMES)) == ["rps", "quiz"]
    assert set(FIRST_GAMES) < set(GAMES)


def test_quiz_content() -> None:
    content = load("quiz")
    assert len(content["questions"]) >= 200
    for item in content["questions"]:
        assert item["t"] in TOPICS
        for language in ("en", "hu"):
            text, *answers = item[language]
            assert text and len(answers) == 4
            assert len({a.casefold() for a in answers}) == 4, item


def test_word_lists() -> None:
    words = load("words")
    for language in ("en", "hu"):
        alphabet = set(ALPHABETS[language]) | set(" -")
        items = [w for group in words[language].values() for w in group]
        assert len(items) >= 200
        for word in items:
            assert set(word.upper()) <= alphabet, word


def test_quiz_flow_and_hidden_answers() -> None:
    options = QUIZ.check_options({"lang": "hu", "questions": 5, "topic": "sport"})
    state = QUIZ.new_state(3, options, RNG)
    assert len(state["questions"]) == 5
    assert all(q["topic"] == "sport" for q in state["questions"])
    assert QUIZ.to_move(state) == [0, 1, 2]
    correct = state["questions"][0]["correct"]
    state = QUIZ.apply(state, 1, {"answer": correct}, RNG)
    view = QUIZ.view(state, 2)
    assert "correct" not in view["questions"][-1]
    assert len(view["questions"]) == 1
    assert view["answers"] == [None, -1, None]
    with pytest.raises(IllegalMove):
        QUIZ.apply(state, 1, {"answer": correct}, RNG)  # the same answer again
    with pytest.raises(IllegalMove):
        QUIZ.apply(state, 1, {"skip": True}, RNG)  # only the host skips
    state = QUIZ.apply(state, 0, {"answer": (correct + 1) % 4}, RNG)
    state = QUIZ.apply(state, 0, {"skip": True}, RNG)
    assert state["index"] == 1
    assert state["scores"] == [0, 1, 0]
    assert state["history"][0]["answers"][2] is None
    # Seat 2 quits; the others finish.
    state = QUIZ.drop(state, 2, RNG)
    for _ in range(4):
        right = state["questions"][state["index"]]["correct"]
        state = QUIZ.apply(state, 0, {"answer": right}, RNG)
        state = QUIZ.apply(state, 1, {"answer": right}, RNG)
    outcome = QUIZ.outcome(state)
    assert outcome is not None and outcome.winner == 1
    assert QUIZ.view(state, 0)["questions"][0]["correct"] == correct


def test_quiz_tie_is_a_draw() -> None:
    state = QUIZ.new_state(2, QUIZ.check_options({"questions": 5}), RNG)
    for _ in range(5):
        state = QUIZ.apply(state, 0, {"answer": 0}, RNG)
        state = QUIZ.apply(state, 1, {"answer": 0}, RNG)
    assert QUIZ.outcome(state).winner is None


def test_quiz_rejects_bad_options() -> None:
    with pytest.raises(IllegalMove):
        QUIZ.check_options({"lang": "de"})
    with pytest.raises(IllegalMove):
        QUIZ.check_options({"topic": "nope"})


def test_wordguess_own_word() -> None:
    options = WORDGUESS.check_options({"lang": "hu", "lives": 6})
    setup = WORDGUESS.check_setup({"word": " Túrós  csusza ", "hint": "étel"}, options)
    assert setup["word"] == "TÚRÓS CSUSZA"
    with pytest.raises(IllegalMove):
        WORDGUESS.check_setup({"word": "abc1"}, options)
    with pytest.raises(IllegalMove):
        WORDGUESS.check_setup({"hint": "no word"}, options)
    state = WORDGUESS.start(3, options, setup, RNG)
    assert sorted(state["order"]) == [1, 2]
    assert "word" not in WORDGUESS.view(state, 1)
    assert WORDGUESS.view(state, 0)["word"] == "TÚRÓS CSUSZA"
    view = WORDGUESS.view(state, 1)
    assert view["pattern"][5] == " "
    assert view["hint"] == "étel"
    first, second = state["order"]
    state = WORDGUESS.apply(state, first, {"letter": "s"}, RNG)
    assert state["scores"][first] == 3
    assert WORDGUESS.to_move(state) == [second]
    with pytest.raises(IllegalMove):
        WORDGUESS.apply(state, second, {"letter": "S"}, RNG)
    state = WORDGUESS.apply(state, second, {"letter": "U"}, RNG)  # U is not Ú
    assert state["scores"][second] == 1
    state = WORDGUESS.apply(state, first, {"word": "túrós csusza"}, RNG)
    outcome = WORDGUESS.outcome(state)
    assert outcome is not None and outcome.winner == first
    assert state["history"][0]["solved_by"] == first


def test_wordguess_host_wins_when_lives_run_out() -> None:
    options = WORDGUESS.check_options({"lang": "en", "lives": 6})
    state = WORDGUESS.start(2, options, {"word": "OWL"}, RNG)
    for letter in "ABCDEF":
        state = WORDGUESS.apply(state, 1, {"letter": letter}, RNG)
    outcome = WORDGUESS.outcome(state)
    assert outcome is not None and outcome.winner == 0 and outcome.reason == "hanged"


def test_wordguess_list_rounds() -> None:
    options = WORDGUESS.check_options({"lang": "en", "words": 3})
    state = WORDGUESS.new_state(2, options, RNG)
    assert sorted(state["order"]) == [0, 1]
    for _ in range(3):
        word = state["words"][state["round"]]["word"]
        seat = WORDGUESS.to_move(state)[0]
        state = WORDGUESS.apply(state, seat, {"word": word}, RNG)
    assert WORDGUESS.outcome(state) is not None
    assert len(state["history"]) == 3


def test_dice_scores() -> None:
    assert score("threes", [3, 3, 1, 3, 6]) == 9
    assert score("three_kind", [3, 3, 1, 3, 6]) == 16
    assert score("four_kind", [3, 3, 1, 3, 6]) == 0
    assert score("full_house", [2, 2, 5, 5, 5]) == 25
    assert score("full_house", [5, 5, 5, 5, 5]) == 0
    assert score("small_straight", [1, 3, 4, 2, 6]) == 30
    assert score("large_straight", [2, 3, 4, 5, 6]) == 40
    assert score("large_straight", [1, 3, 4, 5, 6]) == 0
    assert score("five_kind", [4, 4, 4, 4, 4]) == 50
    assert score("chance", [1, 2, 3, 4, 6]) == 16
    upper = {"ones": 3, "twos": 6, "threes": 9, "fours": 12, "fives": 15, "sixes": 18}
    assert total(upper) == 63 + 35


def test_dice_game() -> None:
    state = DICE.new_state(2, DICE.default_options(), RNG)
    first = DICE.to_move(state)[0]
    with pytest.raises(IllegalMove):
        DICE.apply(state, first, {"box": "chance"}, RNG)  # roll first
    state = DICE.apply(state, first, {"roll": True}, RNG)
    kept = state["dice"][0]
    state = DICE.apply(state, first, {"roll": True, "held": [True, False, False, False, False]}, RNG)
    assert state["dice"][0] == kept
    state = DICE.apply(state, first, {"roll": True}, RNG)
    with pytest.raises(IllegalMove):
        DICE.apply(state, first, {"roll": True}, RNG)
    state = DICE.apply(state, first, {"box": "chance"}, RNG)
    with pytest.raises(IllegalMove):
        DICE.apply(state, first, {"roll": True}, RNG)
    for _ in range(len(BOXES) * 2 - 1):
        seat = DICE.to_move(state)[0]
        state = DICE.apply(state, seat, {"roll": True}, RNG)
        free = allowed(state["dice"], state["sheets"][seat])[0]
        state = DICE.apply(state, seat, {"box": free}, RNG)
    assert DICE.outcome(state) is not None
    assert all(len(sheet) == len(BOXES) for sheet in state["sheets"])


def test_dice_joker() -> None:
    fours = [4, 4, 4, 4, 4]
    # 5 of a kind box still open: no joker.
    assert score("large_straight", fours, {}) == 0
    assert allowed(fours, {}) == list(BOXES)
    # Box filled: the matching upper box first.
    sheet = {"five_kind": 0}
    assert allowed(fours, sheet) == ["fours"]
    # Upper box filled: any open lower box, in full.
    sheet = {"five_kind": 0, "fours": 8, "chance": 20}
    lower = ["three_kind", "four_kind", "full_house", "small_straight", "large_straight"]
    assert allowed(fours, sheet) == lower
    assert score("large_straight", fours, sheet) == 40
    assert score("small_straight", fours, sheet) == 30
    assert score("full_house", fours, sheet) == 25
    assert score("four_kind", fours, sheet) == 20
    # Lower section full: an upper box, zeroed.
    sheet = {box: 0 for box in BOXES if box not in ("ones", "sixes")}
    assert allowed(fours, sheet) == ["ones", "sixes"]
    assert score("ones", fours, sheet) == 0


def test_dice_joker_move() -> None:
    state = DICE.new_state(2, DICE.default_options(), RNG)
    seat = DICE.to_move(state)[0]
    state["sheets"][seat] = {"five_kind": 50, "fours": 12}
    state["dice"], state["rolls"] = [4, 4, 4, 4, 4], 3
    with pytest.raises(IllegalMove):
        DICE.apply(state, seat, {"box": "ones"}, RNG)
    state = DICE.apply(state, seat, {"box": "large_straight"}, RNG)
    assert state["sheets"][seat]["large_straight"] == 40
    assert state["extra"][seat] == 100
    assert state["scores"][seat] == 50 + 12 + 40 + 100
    assert state["last"]["bonus"] == 100
    # A zeroed 5 of a kind box gives the joker but no bonus; old games lack "extra".
    other = DICE.to_move(state)[0]
    del state["extra"]
    state["sheets"][other] = {"five_kind": 0}
    state["dice"], state["rolls"] = [2, 2, 2, 2, 2], 1
    with pytest.raises(IllegalMove):
        DICE.apply(state, other, {"box": "chance"}, RNG)
    state = DICE.apply(state, other, {"box": "twos"}, RNG)
    assert state["sheets"][other]["twos"] == 10
    assert state["extra"][other] == 0


def test_dice_skip_and_quit() -> None:
    state = DICE.new_state(3, DICE.default_options(), RNG)
    current = DICE.to_move(state)[0]
    state = DICE.apply(state, 0, {"skip": True}, RNG)
    assert DICE.to_move(state)[0] != current
    state = DICE.drop(state, DICE.to_move(state)[0], RNG)
    assert DICE.to_move(state)[0] not in state["left"]


def test_whoami() -> None:
    options = WHOAMI.check_options({"questions": 10})
    with pytest.raises(IllegalMove):
        WHOAMI.check_setup({}, options)
    setup = WHOAMI.check_setup({"secret": "Grandma's cat"}, options)
    state = WHOAMI.start(3, options, setup, RNG)
    assert WHOAMI.view(state, 1)["secret"] is None
    assert WHOAMI.view(state, 0)["secret"] == "Grandma's cat"
    asker = WHOAMI.to_move(state)[0]
    assert asker != 0
    state = WHOAMI.apply(state, asker, {"ask": "Is it an animal?"}, RNG)
    assert WHOAMI.to_move(state) == [0]
    with pytest.raises(IllegalMove):
        WHOAMI.apply(state, 0, {"answer": "wrong"}, RNG)  # questions get yes/no/maybe
    state = WHOAMI.apply(state, 0, {"answer": "yes"}, RNG)
    guesser = WHOAMI.to_move(state)[0]
    assert guesser not in (0, asker)
    state = WHOAMI.apply(state, guesser, {"guess": "The cat"}, RNG)
    state = WHOAMI.apply(state, 0, {"answer": "correct"}, RNG)
    outcome = WHOAMI.outcome(state)
    assert outcome is not None and outcome.winner == guesser
    assert WHOAMI.view(state, 1)["secret"] == "Grandma's cat"


def test_whoami_limit_and_host_quit() -> None:
    options = WHOAMI.check_options({"questions": 10})
    state = WHOAMI.start(2, options, {"secret": "x"}, RNG)
    for _ in range(10):
        state = WHOAMI.apply(state, 1, {"ask": "?"}, RNG)
        state = WHOAMI.apply(state, 0, {"answer": "no"}, RNG)
    outcome = WHOAMI.outcome(state)
    assert outcome is not None and outcome.winner == 0
    state = WHOAMI.start(3, options, {"secret": "x"}, RNG)
    state = WHOAMI.drop(state, 0, RNG)
    assert WHOAMI.outcome(state).reason == "abandoned"


def test_quiz_change_answer_once() -> None:
    options = QUIZ.check_options({"lang": "en", "questions": 5})
    state = QUIZ.new_state(3, options, RNG)
    state = QUIZ.apply(state, 0, {"answer": 0}, RNG)
    # Same answer again: refused; another one: allowed once.
    with pytest.raises(IllegalMove):
        QUIZ.apply(state, 0, {"answer": 0}, RNG)
    state = QUIZ.apply(state, 0, {"answer": 1}, RNG)
    assert state["answers"][0] == 1
    with pytest.raises(IllegalMove):
        QUIZ.apply(state, 0, {"answer": 2}, RNG)
    # The next question resets it; once everyone answered, no more changes.
    state = QUIZ.apply(state, 1, {"answer": 0}, RNG)
    state = QUIZ.apply(state, 2, {"answer": 0}, RNG)
    assert state["index"] == 1
    assert state["changed"] == [False, False, False]
    assert state["history"][0]["answers"][0] == 1
    state = QUIZ.apply(state, 2, {"answer": 3}, RNG)
    state = QUIZ.apply(state, 2, {"answer": 2}, RNG)
    assert state["answers"][2] == 2


def test_quiz_old_state_without_changed() -> None:
    options = QUIZ.check_options({"lang": "en", "questions": 5})
    state = QUIZ.new_state(2, options, RNG)
    del state["changed"]  # a game started before this version
    state = QUIZ.apply(state, 0, {"answer": 0}, RNG)
    state = QUIZ.apply(state, 0, {"answer": 1}, RNG)
    assert state["changed"] == [True, False]
