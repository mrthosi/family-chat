"""Who am I?: the host thinks of someone or something; the others find out.

Guessers take turns to ask a yes/no question or to guess. The host answers
with buttons. Whoever guesses right wins; if nobody does within the question
limit, the host wins.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, next_in_order, text_field

ASK_ANSWERS = ("yes", "no", "maybe", "correct")
GUESS_ANSWERS = ("correct", "wrong")


class WhoAmI(GroupRules):
    """State: the secret, the turn order, the open question and the log."""

    info = GameInfo(
        id="whoami",
        min_players=2,
        max_players=12,
        kinds=("direct", "group", "wall"),
        options={"questions": (20, 10, 30)},
        lobby=True,
        setup={"secret": True, "hint": False},
    )

    def check_setup(self, setup: dict[str, Any] | None, options: dict[str, Any]) -> dict[str, str]:
        result = super().check_setup(setup, options)
        if len(result["secret"]) > 60 or len(result.get("hint", "")) > 60:
            raise IllegalMove("too long")
        return result

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        raise IllegalMove("missing secret")

    def start(
        self, players: int, options: dict[str, Any], setup: dict[str, str], rng: random.Random
    ) -> State:
        order = list(range(1, players))
        rng.shuffle(order)
        return {
            "secret": setup["secret"],
            "hint": setup.get("hint") or None,
            "order": order,
            "turn": 0,
            "pending": None,  # {"seat", "kind": "ask" | "guess", "text"}
            "log": [],  # [{"seat", "kind", "text", "answer"}, ...]
            "asked": 0,
            "limit": options["questions"],
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        if state["pending"] is not None:
            return [0]
        return [state["order"][state["turn"]]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        pending = state["pending"]
        if pending is None:
            kind = "guess" if "guess" in move else "ask"
            state["pending"] = {"seat": seat, "kind": kind, "text": text_field(move, kind, 200)}
            return
        answer = move.get("answer")
        if answer not in (ASK_ANSWERS if pending["kind"] == "ask" else GUESS_ANSWERS):
            raise IllegalMove("invalid answer")
        state["log"].append({**pending, "answer": answer})
        state["pending"] = None
        state["asked"] += 1
        if answer == "correct":
            finish(state, pending["seat"], "guessed")
        elif state["asked"] >= state["limit"]:
            finish(state, 0, "not_guessed")
        else:
            self._pass_turn(state)

    def _pass_turn(self, state: State) -> None:
        index = next_in_order(state["order"], state["turn"], state["left"])
        if index < 0:
            finish(state, None, "abandoned")
        else:
            state["turn"] = index

    def _skip(self, state: State, rng: random.Random) -> None:
        if state["pending"] is not None:
            raise IllegalMove("answer the question first")
        self._pass_turn(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if seat == 0 or not self.active_seats(state, state["order"]):
            finish(state, None, "abandoned")
            return
        if state["pending"] is not None and state["pending"]["seat"] == seat:
            state["pending"] = None
        if state["pending"] is None and state["order"][state["turn"]] == seat:
            self._pass_turn(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        if state["result"] or seat == 0:
            return state
        return {**state, "secret": None}


RULES = WhoAmI()
