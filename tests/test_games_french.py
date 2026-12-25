"""Unit tests of the French pack (no Home Assistant needed)."""

from __future__ import annotations

from custom_components.family_chat.games.french import arrange, is_joker, pack


def test_pack() -> None:
    assert len(pack()) == len(set(pack())) == 52
    double = pack(2, jokers=True)
    assert len(double) == 108
    assert double.count("sA") == 2
    assert sum(is_joker(card) for card in double) == 4


def test_arrange() -> None:
    assert arrange(["XB", "cK", "hT", "h9", "XR", "sA", "h9"]) == ["sA", "h9", "h9", "hT", "cK", "XR", "XB"]
