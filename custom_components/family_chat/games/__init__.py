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
}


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
