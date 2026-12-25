"""The French pack (52 cards and jokers), shared by the card games.

A card is a two-character string: the suit (``s`` spades, ``h`` hearts,
``d`` diamonds, ``c`` clubs) and the rank (``A 2-9 T J Q K``). The jokers are
``XR`` (red) and ``XB`` (black). With more than one pack in play the same
card may appear more than once.
"""

from __future__ import annotations

from .cards import shuffled as shuffled  # works for any pack

SUITS = "shdc"
RANKS = "A23456789TJQK"
JOKERS = ("XR", "XB")


def pack(count: int = 1, jokers: bool = False) -> list[str]:
    """Return ``count`` whole packs, unshuffled, with two jokers in each if asked."""
    one = [suit + rank for suit in SUITS for rank in RANKS]
    if jokers:
        one += JOKERS
    return one * count


def is_joker(card: str) -> bool:
    """Return whether the card is a joker."""
    return card in JOKERS


def arrange(hand: list[str]) -> list[str]:
    """Return a hand sorted by suit, then rank (ace low), jokers last."""

    def key(card: str) -> tuple[int, int]:
        if is_joker(card):
            return len(SUITS), JOKERS.index(card)
        return SUITS.index(card[0]), RANKS.index(card[1])

    return sorted(hand, key=key)
