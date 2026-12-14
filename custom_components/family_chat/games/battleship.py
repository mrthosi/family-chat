"""Battleship: place a hidden fleet, then take turns firing at the other grid.

Ships are straight, may not overlap and may not touch each other, not even
at a corner. Only the server knows where the opponent's ships are; a sunk
ship is revealed to both players.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GameRules, IllegalMove, Move, State, finish, int_field

SIZE = 10
FLEET = (5, 4, 3, 3, 2)

Cell = tuple[int, int]


def _ship_cells(raw: Any) -> list[Cell]:
    if not isinstance(raw, list) or not raw:
        raise IllegalMove("invalid ship")
    cells: list[Cell] = []
    for item in raw:
        if not isinstance(item, list) or len(item) != 2:
            raise IllegalMove("invalid ship")
        r = int_field({"r": item[0]}, "r", 0, SIZE)
        c = int_field({"c": item[1]}, "c", 0, SIZE)
        cells.append((r, c))
    cells.sort()
    rows = {r for r, _ in cells}
    cols = {c for _, c in cells}
    if len(rows) == 1:
        expected = [(cells[0][0], cells[0][1] + i) for i in range(len(cells))]
    elif len(cols) == 1:
        expected = [(cells[0][0] + i, cells[0][1]) for i in range(len(cells))]
    else:
        raise IllegalMove("ships must be straight")
    if cells != expected:
        raise IllegalMove("ships must be straight")
    return cells


def validate_fleet(raw: Any) -> list[list[Cell]]:
    """Return the ships of a placement, or raise IllegalMove."""
    if not isinstance(raw, list):
        raise IllegalMove("invalid fleet")
    ships = [_ship_cells(ship) for ship in raw]
    if sorted(len(s) for s in ships) != sorted(FLEET):
        raise IllegalMove("wrong ships")
    owner: dict[Cell, int] = {}
    for index, ship in enumerate(ships):
        for cell in ship:
            owner[cell] = index
    for index, ship in enumerate(ships):
        for r, c in ship:
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    other = owner.get((r + dr, c + dc))
                    if other is not None and other != index:
                        raise IllegalMove("ships may not touch")
    return ships


def random_fleet(rng: random.Random) -> list[list[Cell]]:
    """Return a valid random placement."""
    while True:
        ships: list[list[Cell]] = []
        blocked: set[Cell] = set()
        for length in FLEET:
            for _attempt in range(200):
                horizontal = rng.random() < 0.5
                r = rng.randrange(SIZE if horizontal else SIZE - length + 1)
                c = rng.randrange(SIZE - length + 1 if horizontal else SIZE)
                cells = [(r, c + i) if horizontal else (r + i, c) for i in range(length)]
                if not any(cell in blocked for cell in cells):
                    break
            else:
                break  # start over
            ships.append(cells)
            for sr, sc in cells:
                blocked.update((sr + dr, sc + dc) for dr in (-1, 0, 1) for dc in (-1, 0, 1))
        if len(ships) == len(FLEET):
            return ships


class Battleship(GameRules):
    """Seat 0 fires first once both fleets are placed."""

    info = GameInfo(id="battleship")

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        return {
            "fleets": [None, None],  # [[{"cells": [[r, c], ...], "sunk": bool}, ...], ...]
            "shots": [[], []],  # shots fired by each seat: [[r, c, hit], ...]
            "turn": 0,
            "last": None,
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        waiting = [seat for seat, fleet in enumerate(state["fleets"]) if fleet is None]
        return waiting or [state["turn"]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        action = move.get("action")
        if state["fleets"][seat] is None:
            if action == "random":
                ships = random_fleet(rng)
            elif action == "place":
                ships = validate_fleet(move.get("ships"))
            else:
                raise IllegalMove("place your ships first")
            state["fleets"][seat] = [{"cells": [list(c) for c in ship], "sunk": False} for ship in ships]
            return
        if action != "fire":
            raise IllegalMove("invalid action")
        row = int_field(move, "row", 0, SIZE)
        col = int_field(move, "col", 0, SIZE)
        if any(s[0] == row and s[1] == col for s in state["shots"][seat]):
            raise IllegalMove("already fired there")
        target = state["fleets"][1 - seat]
        hit_ship = next((ship for ship in target if [row, col] in ship["cells"]), None)
        state["shots"][seat].append([row, col, hit_ship is not None])
        state["last"] = [seat, row, col]
        if hit_ship is not None:
            hits = {(s[0], s[1]) for s in state["shots"][seat] if s[2]}
            if all((r, c) in hits for r, c in hit_ship["cells"]):
                hit_ship["sunk"] = True
            if all(ship["sunk"] for ship in target):
                finish(state, seat, "sunk")
                return
        state["turn"] = 1 - seat

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        over = state["result"] is not None
        fleets = []
        for owner, fleet in enumerate(state["fleets"]):
            if fleet is None:
                fleets.append(None)
            elif owner == seat or over:
                fleets.append(fleet)
            else:
                fleets.append([ship for ship in fleet if ship["sunk"]])
        return {
            **state,
            "fleets": fleets,
            "ready": [fleet is not None for fleet in state["fleets"]],
            "fleet_sizes": list(FLEET),
            "size": SIZE,
        }


RULES = Battleship()
