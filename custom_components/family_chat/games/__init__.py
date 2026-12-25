"""Optional games.

This file only lists the games (ids and names). The rest of the package is
imported only when games are enabled in the integration options:
``load_rules`` imports the rule modules of the enabled games, and the
integration imports ``service`` and ``websocket`` only when at least one
game is enabled.

To add a game: write a rule module with a ``RULES`` object (see ``base``),
add it to ``GAMES`` below, and add its board to the frontend.
"""

from __future__ import annotations

import importlib
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .base import GameRules

# game id -> display names. The order is the order shown in the UI.
GAMES: dict[str, dict[str, str]] = {
    "tictactoe": {"en": "Tic-tac-toe", "hu": "Amőba"},
    "connect4": {"en": "Connect four", "hu": "Négy a sorban"},
    "reversi": {"en": "Reversi", "hu": "Reversi"},
    "battleship": {"en": "Battleship", "hu": "Torpedó"},
    "dots": {"en": "Dots and boxes", "hu": "Pötty és doboz"},
    "chess": {"en": "Chess", "hu": "Sakk"},
    "rps": {"en": "Rock, paper, scissors", "hu": "Kő, papír, olló"},
    "quiz": {"en": "Quiz", "hu": "Kvíz"},
    "wordguess": {"en": "Word guess", "hu": "Szókitaláló"},
    "dice": {"en": "Dice poker", "hu": "Kockapóker"},
    "whoami": {"en": "Who am I?", "hu": "Ki vagyok én?"},
    "sketch": {"en": "Draw and guess", "hu": "Rajzolós találgatás"},
    "story": {"en": "Story chain", "hu": "Közös történet"},
    "teamquiz": {"en": "Team quiz", "hu": "Csapatkvíz"},
    "spy": {"en": "Who is the spy?", "hu": "Ki a kém?"},
    "charades": {"en": "Say it, draw it, act it!", "hu": "Mondd, rajzold, mutasd!"},
    "makao": {"en": "Makaó", "hu": "Makaó"},
    "zsir": {"en": "Zsírozás", "hu": "Zsírozás"},
    "huszonegy": {"en": "Twenty-one", "hu": "Huszonegy"},
    "blackjack": {"en": "Black jack", "hu": "Black jack"},
    "romi": {"en": "Rummy", "hu": "Römi"},
    "tarka": {"en": "Tarka", "hu": "Tarka"},
    "holdem": {"en": "Texas Hold'em poker", "hu": "Texas Hold'em póker"},
}

# Games of the releases before the options remembered which games they
# offered. Games added later are switched on until the user unticks them.
FIRST_GAMES = ("tictactoe", "connect4", "reversi", "battleship", "dots", "chess", "rps")


def enabled_games(selected: list[str] | None, offered: list[str] | None) -> list[str]:
    """Return the enabled games from the saved options.

    ``selected`` is the saved selection (None: never saved, all games on) and
    ``offered`` the games the options form listed when it was saved.
    """
    if selected is None:
        return list(GAMES)
    if not selected:
        return []  # games switched off: keep new ones off too
    known = FIRST_GAMES if offered is None else offered
    return [game for game in GAMES if game in selected or game not in known]


def game_name(game_id: str, language: str | None = None) -> str:
    """Return the display name of a game."""
    names = GAMES.get(game_id, {})
    base = (language or "en").split("-")[0].lower()
    return names.get(base) or names.get("en") or game_id


def load_rules(game_ids: list[str]) -> dict[str, GameRules]:
    """Import the rule modules of the given games (blocking: run in an executor)."""
    result: dict[str, GameRules] = {}
    for game_id in GAMES:
        if game_id in game_ids:
            module = importlib.import_module(f"{__name__}.{game_id}")
            result[game_id] = module.RULES
    return result
