"""Helpers for short texts people type as items (shared lists, polls)."""

from __future__ import annotations

import re
import unicodedata

from .const import MAX_LIST_ITEM_LENGTH

# "- milk", "• milk", "* milk", "1. milk", "[ ] milk"
_BULLET = re.compile(r"^\s*(?:[-–•*·]+|\d+[.)]|\[\s?[xX]?\s?\])\s*")


def normalize(text: str) -> str:
    """Return the form two items are compared in: no case, accents or extra spaces."""
    decomposed = unicodedata.normalize("NFKD", text)
    stripped = "".join(char for char in decomposed if not unicodedata.combining(char))
    return " ".join(stripped.casefold().split())


def clean_item(text: str, limit: int = MAX_LIST_ITEM_LENGTH) -> str:
    """Tidy one item as typed: no bullet, single spaces, limited length."""
    text = _BULLET.sub("", text, count=1)
    return " ".join(text.split())[:limit].strip()
