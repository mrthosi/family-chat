"""Battleship bot: random fleet; random, hunt-and-target or probability firing.

It only knows its own shots and the ships it has sunk, exactly like a person.
"""

from __future__ import annotations

import random

from ..base import Move, State
from . import EASY, HARD, Bot, pick_best

Cell = tuple[int, int]
NEIGHBOURS = ((-1, 0), (1, 0), (0, -1), (0, 1))


class BattleshipBot(Bot):
    """Fires at the cells most likely to hold a ship."""

    def choose(self, state: State, seat: int, level: str, rng: random.Random) -> Move:
        if state["fleets"][seat] is None:
            return {"action": "random"}
        size: int = state["size"]
        shots = state["shots"][seat]
        tried = {(r, c) for r, c, _ in shots}
        sunk_ships = state["fleets"][1 - seat] or []
        sunk = {(r, c) for ship in sunk_ships for r, c in ship["cells"]}
        # Open hits: hit, but the ship is not sunk yet.
        open_hits = [(r, c) for r, c, hit in shots if hit and (r, c) not in sunk]
        # Ships never touch: no ship next to a sunk one, nor diagonal to a hit.
        empty = set()
        for r, c in sunk:
            empty.update((r + dr, c + dc) for dr in (-1, 0, 1) for dc in (-1, 0, 1))
        for r, c, hit in shots:
            if hit:
                empty.update((r + dr, c + dc) for dr in (-1, 1) for dc in (-1, 1))
        free = [
            (r, c) for r in range(size) for c in range(size) if (r, c) not in tried and (r, c) not in empty
        ] or [(r, c) for r in range(size) for c in range(size) if (r, c) not in tried]
        remaining = list(state["fleet_sizes"])
        for ship in sunk_ships:
            if len(ship["cells"]) in remaining:
                remaining.remove(len(ship["cells"]))

        if level == EASY:
            targets = self._around(open_hits, free)
            if targets and rng.random() < 0.6:
                return self._fire(rng.choice(targets))
            return self._fire(rng.choice(free))
        if level == HARD:
            return self._fire(self._densest(size, free, tried, empty, open_hits, remaining, rng))
        targets = self._line_targets(open_hits, free) or self._around(open_hits, free)
        if targets:
            return self._fire(rng.choice(targets))
        smallest = min(remaining, default=2)
        # Hunting: a checkerboard pattern (spaced by the smallest ship) is enough.
        spaced = [(r, c) for r, c in free if (r + c) % smallest == 0]
        return self._fire(rng.choice(spaced or free))

    @staticmethod
    def _fire(cell: Cell) -> Move:
        return {"action": "fire", "row": cell[0], "col": cell[1]}

    @staticmethod
    def _around(hits: list[Cell], free: list[Cell]) -> list[Cell]:
        allowed = set(free)
        return sorted({(r + dr, c + dc) for r, c in hits for dr, dc in NEIGHBOURS} & allowed)

    @staticmethod
    def _line_targets(hits: list[Cell], free: list[Cell]) -> list[Cell]:
        """Extend a line of two or more open hits at either end."""
        allowed = set(free)
        hit_set = set(hits)
        result = set()
        for r, c in hits:
            for dr, dc in ((0, 1), (1, 0)):
                if (r + dr, c + dc) not in hit_set:
                    continue
                for sign in (1, -1):
                    rr, cc = r, c
                    while (rr, cc) in hit_set:
                        rr, cc = rr + sign * dr, cc + sign * dc
                    if (rr, cc) in allowed:
                        result.add((rr, cc))
        return sorted(result)

    @staticmethod
    def _densest(
        size: int,
        free: list[Cell],
        tried: set[Cell],
        empty: set[Cell],
        hits: list[Cell],
        remaining: list[int],
        rng: random.Random,
    ) -> Cell:
        """Count, for every cell, the possible placements of the ships left over it."""
        allowed = set(free)
        hit_set = set(hits)
        density: dict[Cell, float] = dict.fromkeys(free, 0.0)
        for length in remaining:
            for horizontal in (True, False):
                for r in range(size if horizontal else size - length + 1):
                    for c in range(size - length + 1 if horizontal else size):
                        cells = [(r, c + i) if horizontal else (r + i, c) for i in range(length)]
                        if any(cell not in allowed and cell not in hit_set for cell in cells):
                            continue
                        covered = sum(1 for cell in cells if cell in hit_set)
                        weight = 1.0 if hits and not covered else 1.0 + 50.0 * covered
                        for cell in cells:
                            if cell in density:
                                density[cell] += weight
        scored = [(value, cell) for cell, value in density.items()]
        if not scored or max(value for value, _ in scored) == 0:
            return rng.choice(free)
        return pick_best(scored, rng)


BOT = BattleshipBot()
