"""Unit tests of the drawing and story games (no Home Assistant needed)."""

from __future__ import annotations

import random

import pytest

from custom_components.family_chat.games import sketch as draw_module
from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.content import load
from custom_components.family_chat.games.sketch import RULES as DRAW, simplify
from custom_components.family_chat.games.story import GENRES, RULES as STORY

RNG = random.Random(3)


class Clock:
    """A clock the tests move by hand."""

    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def clock(monkeypatch: pytest.MonkeyPatch) -> Clock:
    fake = Clock()
    monkeypatch.setattr(draw_module, "clock", fake)
    return fake


def test_content() -> None:
    words = load("sketch")
    openings = load("story")
    for language in ("en", "hu"):
        assert len(words[language]) >= 150
        assert len(set(words[language])) == len(words[language])
        assert set(openings[language]) == set(GENRES) - {"any"}
        assert all(len(lines) >= 8 for lines in openings[language].values())


def test_simplify() -> None:
    assert simplify("  Görög-dinnye! ") == simplify("gorogdinnye")
    assert simplify("Ice cream") == "icecream"


def _drawing(clock: Clock, players: int = 3) -> dict:
    options = DRAW.check_options({"lang": "en", "laps": 1, "time": 60})
    state = DRAW.new_state(players, options, RNG)
    drawer = state["turns"][0]
    assert DRAW.to_move(state) == [drawer]
    # Only the drawer sees the choices.
    other = next(seat for seat in range(players) if seat != drawer)
    assert DRAW.view(state, other)["choices"] is None
    assert len(DRAW.view(state, drawer)["choices"]) == 3
    return DRAW.apply(state, drawer, {"word": "Garden gnome"}, RNG)


def test_draw_round(clock: Clock) -> None:
    state = _drawing(clock)
    drawer = state["turns"][0]
    guessers = [seat for seat in range(3) if seat != drawer]
    assert set(DRAW.to_move(state)) == {drawer, *guessers}
    view = DRAW.view(state, guessers[0])
    assert view["word"] is None
    assert view["pattern"] == [None] * 6 + [" "] + [None] * 5
    assert view["remaining"] == 60

    # Strokes; one from before a clear is dropped quietly.
    epoch = state["epoch"]
    piece = {"c": 1, "w": 6, "p": [10, 10, 500, 500], "n": True}
    state = DRAW.apply(state, drawer, {"stroke": piece, "e": epoch}, RNG)
    state = DRAW.apply(state, drawer, {"stroke": {**piece, "n": False}, "e": epoch}, RNG)
    state = DRAW.apply(state, drawer, {"stroke": piece, "e": epoch}, RNG)
    assert len(state["strokes"]) == 3
    state = DRAW.apply(state, drawer, {"undo": True}, RNG)
    assert len(state["strokes"]) == 2
    state = DRAW.apply(state, drawer, {"stroke": piece, "e": epoch}, RNG)  # stale
    assert len(state["strokes"]) == 2
    with pytest.raises(IllegalMove):
        DRAW.apply(state, drawer, {"stroke": {**piece, "p": [1, 2, 3]}, "e": state["epoch"]}, RNG)
    with pytest.raises(IllegalMove):
        DRAW.apply(state, drawer, {"stroke": {**piece, "p": [1, 2000]}, "e": state["epoch"]}, RNG)
    with pytest.raises(IllegalMove):
        DRAW.apply(state, guessers[0], {"stroke": piece, "e": state["epoch"]}, RNG)

    # A near miss is shown as close only to the guesser.
    state = DRAW.apply(state, guessers[0], {"guess": "garden gnomes"}, RNG)
    assert DRAW.view(state, guessers[0])["guesses"][-1]["close"] is True
    assert DRAW.view(state, guessers[1])["guesses"][-1]["close"] is False

    # Hints: half time shows a letter.
    assert DRAW.deadline(state) == 1030
    clock.now = 1030
    state = DRAW.timeout(state, RNG)
    assert state["phase"] == "draw" and state["hints"] == 1
    assert sum(ch is not None for ch in DRAW.view(state, guessers[0])["pattern"]) == 2

    state = DRAW.apply(state, guessers[1], {"guess": "GARDEN-GNOME"}, RNG)
    assert state["scores"][guessers[1]] == 5
    assert state["scores"][drawer] == 2
    assert DRAW.view(state, guessers[1])["word"] == "Garden gnome"
    assert DRAW.view(state, guessers[1])["guesses"][-1] == {"seat": guessers[1], "ok": True}
    with pytest.raises(IllegalMove):
        DRAW.apply(state, guessers[1], {"guess": "again"}, RNG)
    state = DRAW.apply(state, guessers[0], {"guess": "garden gnome"}, RNG)
    # Everyone found it: the next drawer picks.
    assert state["phase"] == "pick"
    assert state["scores"][guessers[0]] == 4
    assert state["last"]["word"] == "Garden gnome"
    assert len(state["last"]["strokes"]) == 2


def test_draw_time_up_and_end(clock: Clock) -> None:
    state = _drawing(clock, players=2)
    clock.now = 1060
    while DRAW.deadline(state) is not None and DRAW.deadline(state) <= clock.now and state["phase"] == "draw":
        state = DRAW.timeout(state, RNG)
    assert state["phase"] == "pick"
    # The next drawer does not pick in time: a word is chosen for them.
    clock.now += 30
    state = DRAW.timeout(state, RNG)
    assert state["phase"] == "draw"
    drawer = state["turns"][state["turn"]]
    state = DRAW.apply(state, drawer, {"end": True}, RNG)
    assert DRAW.outcome(state) is not None
    assert DRAW.deadline(state) is None
    assert DRAW.view(state, 0)["last"]["strokes"] == []


def test_draw_drop_and_skip(clock: Clock) -> None:
    state = _drawing(clock)
    drawer = state["turns"][0]
    # The drawer quits: the round ends, the others go on.
    state = DRAW.drop(state, drawer, RNG)
    assert state["phase"] == "pick"
    assert DRAW.outcome(state) is None
    # The host stops waiting for the next drawer: the turn moves on.
    skipped = DRAW.apply(state, 0, {"skip": True}, RNG)
    assert skipped["turn"] > state["turn"] or DRAW.outcome(skipped) is not None
    remaining = [seat for seat in range(3) if seat != drawer]
    state = DRAW.drop(state, remaining[0], RNG)
    assert DRAW.outcome(state) is not None


def test_story_flow() -> None:
    options = STORY.check_options({"lang": "hu", "laps": 2, "see": "words", "vote": "off", "secret": "off"})
    state = STORY.start(3, options, {"opening": "Egyszer volt, hol nem volt, volt egyszer egy sárkány."}, RNG)
    assert len(state["turns"]) == 6
    writer = STORY.to_move(state)[0]
    view = STORY.view(state, writer)
    assert view["previous"] == "… volt egyszer egy sárkány."
    other = next(seat for seat in range(3) if seat != writer)
    assert STORY.view(state, other)["previous"] is None
    assert STORY.view(state, other)["opening"] is None
    with pytest.raises(IllegalMove):
        STORY.apply(state, other, {"text": "Hello"}, RNG)
    with pytest.raises(IllegalMove):
        STORY.apply(state, writer, {"text": "   "}, RNG)
    for index in range(6):
        seat = STORY.to_move(state)[0]
        before = STORY.view(state, seat)
        if index:
            assert before["previous"].endswith(f"line {index - 1}.")
            assert all(line["text"] is None for line in before["lines"])
        state = STORY.apply(state, seat, {"text": f"This is line {index}."}, RNG)
    outcome = STORY.outcome(state)
    assert outcome is not None and outcome.winner is None and outcome.reason == "story"
    final = STORY.view(state, None)
    assert final["opening"].startswith("Egyszer")
    assert [line["text"] for line in final["lines"]][-1] == "This is line 5."


def test_story_random_opening_skip_and_drop() -> None:
    options = STORY.check_options({"lang": "en", "laps": 1, "vote": "off"})
    state = STORY.start(3, options, {}, RNG)
    assert any(state["opening"] in lines for lines in load("story")["en"].values())
    writer = STORY.to_move(state)[0]
    assert STORY.view(state, writer)["previous"] == state["opening"]
    state = STORY.apply(state, 0, {"skip": True}, RNG)
    assert STORY.to_move(state)[0] != writer
    state = STORY.drop(state, STORY.to_move(state)[0], RNG)
    if STORY.outcome(state) is None:
        state = STORY.apply(state, STORY.to_move(state)[0], {"text": "The end."}, RNG)
    assert STORY.outcome(state).reason == "story"


def test_story_genre_secret_words_and_votes() -> None:
    options = STORY.check_options({"lang": "en", "laps": 1, "genre": "horror"})
    state = STORY.start(3, options, {}, RNG)
    assert state["opening"] in load("story")["en"]["horror"]
    assert state["voting"] is True
    words = state["words"]
    assert len(words) == 3 and all(words)
    writer = STORY.to_move(state)[0]
    assert STORY.view(state, writer)["word"] == words[0]
    other = next(seat for seat in range(3) if seat != writer)
    assert STORY.view(state, other)["word"] is None
    assert STORY.view(state, other)["words"] is None
    for _ in range(3):
        seat = STORY.to_move(state)[0]
        state = STORY.apply(state, seat, {"text": f"Line by {seat}."}, RNG)
    # Everyone wrote: the story is shown and the players vote.
    assert state["phase"] == "vote" and STORY.outcome(state) is None
    assert sorted(STORY.to_move(state)) == [0, 1, 2]
    assert [line["word"] for line in state["lines"]] == words
    view = STORY.view(state, 0)
    assert view["lines"][0]["text"].startswith("Line by")
    own = next(i for i, line in enumerate(state["lines"]) if line["seat"] == 0)
    with pytest.raises(IllegalMove):
        STORY.apply(state, 0, {"vote": own}, RNG)
    target = next(i for i, line in enumerate(state["lines"]) if line["seat"] == 1)
    state = STORY.apply(state, 0, {"vote": target}, RNG)
    assert STORY.view(state, 2)["votes"] == {"0": -1}
    state = STORY.apply(state, 2, {"vote": target}, RNG)
    state = STORY.apply(state, 1, {"vote": own}, RNG)
    outcome = STORY.outcome(state)
    assert outcome.winner == 1 and outcome.reason == "votes"
    assert state["scores"] == [1, 2, 0]


def test_story_vote_skip_and_two_players() -> None:
    options = STORY.check_options({"lang": "hu", "laps": 1})
    # With two players there is no vote.
    state = STORY.start(2, options, {}, RNG)
    for _ in range(2):
        state = STORY.apply(state, STORY.to_move(state)[0], {"text": "Valami."}, RNG)
    assert STORY.outcome(state).reason == "story"
    # The host stops waiting for the votes.
    state = STORY.start(3, options, {}, RNG)
    for _ in range(3):
        state = STORY.apply(state, STORY.to_move(state)[0], {"text": "Valami."}, RNG)
    target = next(i for i, line in enumerate(state["lines"]) if line["seat"] != 0)
    state = STORY.apply(state, 0, {"vote": target}, RNG)
    state = STORY.apply(state, 0, {"skip": True}, RNG)
    assert STORY.outcome(state).winner == state["lines"][target]["seat"]
