"""Bundled game content (quiz questions, word lists), loaded on first use."""

from __future__ import annotations

from functools import cache
import json
from pathlib import Path
from typing import Any

_DIR = Path(__file__).parent

# Content languages; every pack has these.
LANGUAGES = ("en", "hu")


@cache
def load(name: str) -> Any:
    """Return a content file (blocking: rule modules are imported in an executor)."""
    return json.loads((_DIR / f"{name}.json").read_text(encoding="utf-8"))
