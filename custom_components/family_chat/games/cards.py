"""The 32-card Hungarian (William Tell) pack, shared by the card games.

A card is a two-character string: the suit (``a`` acorns, ``l`` leaves,
``h`` hearts, ``b`` bells) and the rank (``7 8 9 T U O K A``: seven to ten,
under, over, king, ace).
"""

from __future__ import annotations

import random

SUITS = "hbla"
RANKS = "789TUOKA"


def pack(count: int = 1) -> list[str]:
    """Return ``count`` whole packs, unshuffled."""
    return [suit + rank for _ in range(count) for suit in SUITS for rank in RANKS]


def shuffled(cards: list[str], rng: random.Random) -> list[str]:
    """Return the cards in a random order."""
    result = list(cards)
    rng.shuffle(result)
    return result


def arrange(hand: list[str]) -> list[str]:
    """Return a hand sorted by suit, then rank."""
    return sorted(hand, key=lambda card: (SUITS.index(card[0]), RANKS.index(card[1])))
