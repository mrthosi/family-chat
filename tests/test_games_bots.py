"""Tests of the computer players (no Home Assistant needed)."""

from __future__ import annotations

import random

import pytest

from custom_components.family_chat.games import load_rules
from custom_components.family_chat.games.bots import ALONE, BOT_LEVELS, LEVELS, load_bots


@pytest.fixture(autouse=True)
def _think_fast(monkeypatch: pytest.MonkeyPatch) -> None:
    """Short thinking times keep the tests quick."""
    from custom_components.family_chat.games.bots import chess, connect4, reversi

    monkeypatch.setattr(connect4, "TIME_LIMIT", dict.fromkeys(LEVELS, 0.15))
    monkeypatch.setattr(reversi, "TIME_LIMIT", 0.15)
    monkeypatch.setattr(chess, "TIME_LIMIT", dict.fromkeys(LEVELS, 0.3))


PLAYABLE = [game for game, levels in BOT_LEVELS.items() if levels != (ALONE,)]


def _play(game: str, levels: tuple[str, str], seed: int, options: dict | None = None) -> dict:
    """Let two bots play a whole game; every move must be legal."""
    rules = load_rules([game])[game]
    bot = load_bots([game])[game]
    rng = random.Random(seed)
    checked = rules.check_options(options or {})
    if "lang" in checked:
        checked["lang"] = "en"
    state = rules.start(2, checked, {}, rng)
    for _ in range(2000):
        if rules.outcome(state) is not None:
            return state
        seat = rules.to_move(state)[0]
        seen = state if bot.sees_secrets else rules.view(state, seat)
        move = bot.choose(seen, seat, levels[seat], rng)
        state = rules.apply(state, seat, move, rng)
    raise AssertionError("the game did not end")


@pytest.mark.parametrize("game", PLAYABLE)
@pytest.mark.parametrize("level", LEVELS)
def test_bots_play_legal_games(game: str, level: str) -> None:
    if game == "chess" and level != "easy":
        pytest.skip("slow; chess levels are covered below")
    state = _play(game, (level, level), seed=7)
    assert state["result"] is not None


def test_gomoku_bot_finishes_a_game() -> None:
    state = _play("tictactoe", ("medium", "hard"), seed=3, options={"size": 15})
    assert state["result"] is not None


@pytest.mark.parametrize(
    ("game", "options"),
    [
        ("tictactoe", {}),
        ("connect4", {}),
        ("reversi", {}),
        ("battleship", {}),
        ("dots", {"size": 3}),
        ("dice", {}),
        ("zsir", {}),
        ("holdem", {}),
    ],
)
def test_hard_beats_easy(game: str, options: dict) -> None:
    """The hard computer wins most games against the easy one."""
    wins = losses = 0
    for seed in range(6):
        levels = ("hard", "easy") if seed % 2 == 0 else ("easy", "hard")
        hard_seat = levels.index("hard")
        winner = _play(game, levels, seed, options)["result"]["winner"]
        wins += winner == hard_seat
        losses += winner == 1 - hard_seat
    assert wins > losses
    if game == "tictactoe":
        assert losses == 0  # perfect play never loses


def test_tictactoe_hard_never_loses_to_medium() -> None:
    for seed in range(10):
        levels = ("hard", "medium") if seed % 2 else ("medium", "hard")
        winner = _play("tictactoe", levels, seed)["result"]["winner"]
        assert winner in (None, levels.index("hard"))


def test_chess_bot_takes_a_free_queen_and_mates() -> None:
    from custom_components.family_chat.games.chess import RULES as CHESS

    bot = load_bots(["chess"])["chess"]
    rng = random.Random(1)
    # White to move can take the undefended queen on d5.
    board = list("." * 64)
    board[4], board[60], board[18], board[35] = "K", "k", "N", "q"  # e1, e8, c3 knight, d5 queen
    state = CHESS.from_position("".join(board), 0, "", None)
    move = bot.choose(CHESS.view(state, 0), 0, "medium", rng)
    assert move["to"] == "d5"
    # Mate in one: Ra8# with the king on h8 boxed in by pawns.
    board = list("." * 64)
    board[0], board[6], board[63], board[54], board[55] = "R", "K", "k", "p", "p"
    state = CHESS.from_position("".join(board), 0, "", None)
    move = bot.choose(CHESS.view(state, 0), 0, "medium", rng)
    assert (move["from"], move["to"]) == ("a1", "a8")


def test_rps_hard_bot_exploits_habits() -> None:
    bot = load_bots(["rps"])["rps"]
    rng = random.Random(5)
    state = {"history": [["rock", "paper", 1]] * 6, "picks": [None, None], "scores": [0, 0]}
    picks = [bot.choose(state, 0, "hard", rng)["choice"] for _ in range(50)]
    assert picks.count("scissors") > 30


def test_battleship_bot_never_fires_twice() -> None:
    state = _play("battleship", ("medium", "hard"), seed=11)
    for shots in state["shots"]:
        cells = [(r, c) for r, c, _ in shots]
        assert len(cells) == len(set(cells))


def test_quiz_bot_knows_more_on_hard() -> None:
    bot = load_bots(["quiz"])["quiz"]
    rng = random.Random(2)
    state = {"questions": [{"answers": ["a", "b", "c", "d"], "correct": 2}], "index": 0}
    right = {
        level: sum(bot.choose(state, 1, level, rng)["answer"] == 2 for _ in range(400)) for level in LEVELS
    }
    assert right["easy"] < right["medium"] < right["hard"]


def test_wordguess_has_no_bot() -> None:
    assert load_bots(["wordguess"]) == {}
