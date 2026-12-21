"""Story chain: everyone adds a sentence, seeing only the one before it.

The host may give the opening line; otherwise one comes from the bundled
list. Players write in turn (the order is drawn), each round once. A writer
sees only the previous sentence, or with ``see: "words"`` only its last few
words. Once everyone has written, the whole story is revealed with its
authors. There is no winner.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, text_field
from .content import LANGUAGES, load

# Read when the module is imported (in an executor), not in the event loop.
_OPENINGS: dict[str, list[str]] = load("story")

MAX_LINE = 300
# With ``see: "words"`` the writer sees this many words of the previous line.
SEEN_WORDS = 4


class Story(GroupRules):
    """State: the lines written so far and the remaining turns."""

    info = GameInfo(
        id="story",
        min_players=2,
        max_players=12,
        kinds=("direct", "group", "wall"),
        options={"lang": LANGUAGES, "laps": (2, 1, 3, 4, 5), "see": ("sentence", "words")},
        lobby=True,
        setup={"opening": False},
    )

    def check_setup(self, setup: dict[str, Any] | None, options: dict[str, Any]) -> dict[str, str]:
        result = super().check_setup(setup, options)
        if len(result.get("opening", "")) > MAX_LINE:
            raise IllegalMove("too long")
        return result

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        return self.start(players, options, {}, rng)

    def start(
        self, players: int, options: dict[str, Any], setup: dict[str, str], rng: random.Random
    ) -> State:
        order = list(range(players))
        rng.shuffle(order)
        opening = setup.get("opening") or rng.choice(_OPENINGS[options["lang"]])
        return {
            "see": options["see"],
            "opening": opening,
            "lines": [],  # [{"seat", "text"}, ...]
            "turns": order * options["laps"],
            "turn": 0,
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [state["turns"][state["turn"]]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        state["lines"].append({"seat": seat, "text": text_field(move, "text", MAX_LINE)})
        self._advance(state)

    def _advance(self, state: State) -> None:
        """Move on to the next writer who is still playing; finish after the last turn."""
        while True:
            state["turn"] += 1
            if state["turn"] >= len(state["turns"]):
                finish(state, None, "story" if state["lines"] else "abandoned")
                return
            if state["turns"][state["turn"]] not in state["left"]:
                return

    def _skip(self, state: State, rng: random.Random) -> None:
        self._advance(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if not self.active_seats(state, sorted(set(state["turns"]))):
            finish(state, None, "abandoned")
        elif state["turns"][state["turn"]] == seat:
            self._advance(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        if state["result"]:
            return {**state, "turns": None, "count": len(state["lines"]), "total": len(state["turns"])}
        writer = state["turns"][state["turn"]]
        previous = state["lines"][-1]["text"] if state["lines"] else state["opening"]
        seen = None
        if seat == writer:
            seen = previous
            if state["see"] == "words":
                words = previous.split()
                seen = ("… " if len(words) > SEEN_WORDS else "") + " ".join(words[-SEEN_WORDS:])
        return {
            "see": state["see"],
            "opening": None,
            # Who wrote so far, but not what.
            "lines": [{"seat": line["seat"], "text": None} for line in state["lines"]],
            "previous": seen,
            "writer": writer,
            "first": not state["lines"],
            "turns": None,
            "upcoming": [s for s in state["turns"][state["turn"] + 1 :] if s not in state["left"]][:3],
            "count": len(state["lines"]),
            "total": len(state["turns"]),
            "left": state["left"],
            "result": None,
        }


RULES = Story()
