"""The computer player ("🤖 Computer").

Every user has a private chat with the computer, where the games that have a
bot can be played alone. A bot gets what its seat may see of the state (the
game's ``view``), so it cannot peek at the opponent's ships or secret
choice, and returns a move in the same format as a person's client would.
The server checks the move with the game's rules like any other.

The built-in bots are rule-based and run in an executor thread. Another
kind of player (for example a Home Assistant conversation agent) can be
plugged in later by implementing ``Bot`` and returning it from
``load_bots``; the service falls back to a built-in bot if needed.

This package is imported only when games are enabled, and a bot module
only when its game is enabled.
"""

from __future__ import annotations

import importlib
import random
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from ..base import Move, State

# The virtual user id of the computer in games and in its chats.
BOT_ID = "bot"

EASY = "easy"
MEDIUM = "medium"
HARD = "hard"
# Played alone: no computer opponent (group games only).
ALONE = "none"

LEVELS: tuple[str, ...] = (EASY, MEDIUM, HARD)
DEFAULT_LEVEL = MEDIUM

# game id -> the levels offered in the computer chat. The default is MEDIUM
# when offered, otherwise the first value.
BOT_LEVELS: dict[str, tuple[str, ...]] = {
    "tictactoe": LEVELS,
    "connect4": LEVELS,
    "reversi": LEVELS,
    "battleship": LEVELS,
    "dots": LEVELS,
    "chess": LEVELS,
    "rps": LEVELS,
    "quiz": (ALONE, *LEVELS),
    "dice": (ALONE, *LEVELS),
    "makao": LEVELS,
    "zsir": LEVELS,
    "romi": LEVELS,
    "tarka": LEVELS,
    "holdem": LEVELS,
    # The computer picks the words; nobody else guesses.
    "wordguess": (ALONE,),
    # The computer holds the bank in these, so there is no other seat for it.
    "huszonegy": (ALONE,),
    "blackjack": (ALONE,),
}


def default_level(levels: tuple[str, ...]) -> str:
    """Return the level used when none is given."""
    return DEFAULT_LEVEL if DEFAULT_LEVEL in levels else levels[0]


class Bot:
    """A computer player of one game."""

    # True only for bots that need the full state to play at all (the quiz
    # bot "knows" the answer with a chance that depends on the level).
    sees_secrets = False

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        """Return the move of ``seat``; ``state`` is what the seat may see."""
        raise NotImplementedError

    def accept_draw(self, state: State, seat: int, level: str) -> bool:
        """Answer a draw offer (games with draw offers only)."""
        return False


def load_bots(game_ids: list[str]) -> dict[str, Bot]:
    """Import the bots of the given games (blocking: run in an executor)."""
    result: dict[str, Bot] = {}
    for game_id in game_ids:
        if BOT_LEVELS.get(game_id, (ALONE,)) == (ALONE,):
            continue  # played alone only: no bot needed
        module = importlib.import_module(f"{__name__}.{game_id}")
        result[game_id] = module.BOT
    return result


def pick_best(scored: list[tuple[float, Any]], rng: random.Random) -> Any:
    """Return a random one of the best scored items."""
    best = max(score for score, _ in scored)
    return rng.choice([item for score, item in scored if score == best])
