"""Quiz: everyone answers the same multiple-choice questions at their own pace.

The next question comes when every player has answered (or the host skips
the ones who have not). Until then everyone may change their answer once.
A right answer is worth one point.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, int_field
from .content import LANGUAGES, load

_CONTENT = load("quiz")
TOPICS: tuple[str, ...] = tuple(_CONTENT["topics"])


class Quiz(GroupRules):
    """State: the chosen questions, the answers to the current one and the scores."""

    info = GameInfo(
        id="quiz",
        min_players=2,
        max_players=12,
        kinds=("direct", "group", "wall"),
        options={"lang": LANGUAGES, "questions": (10, 5, 15), "topic": ("mixed", *TOPICS)},
        lobby=True,
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        pool = [q for q in _CONTENT["questions"] if options["topic"] == "mixed" or q["t"] == options["topic"]]
        questions = []
        for item in rng.sample(pool, min(options["questions"], len(pool))):
            text, right, *wrong = item[options["lang"]]
            answers = [right, *wrong]
            rng.shuffle(answers)
            questions.append(
                {"topic": item["t"], "text": text, "answers": answers, "correct": answers.index(right)}
            )
        return {
            "lang": options["lang"],
            "questions": questions,
            "index": 0,
            "answers": [None] * players,
            "changed": [False] * players,  # who has changed their answer to this question
            "history": [],  # [{"answers": [...], "correct": n}, ...] per finished question
            "scores": [0] * players,
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [
            seat
            for seat, answer in enumerate(state["answers"])
            if answer is None and seat not in state["left"]
        ]

    def require_turn(self, state: State, seat: int) -> None:
        """Also let a player who answered change it once, while the question is open."""
        if self.outcome(state) is None and state["answers"][seat] is not None and seat not in state["left"]:
            if state.get("changed", [False] * len(state["answers"]))[seat]:
                raise IllegalMove("the answer was already changed")
            return
        super().require_turn(state, seat)

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        question = state["questions"][state["index"]]
        answer = int_field(move, "answer", 0, len(question["answers"]))
        changed = state.setdefault("changed", [False] * len(state["answers"]))
        if state["answers"][seat] is not None:
            if answer == state["answers"][seat]:
                raise IllegalMove("that is already your answer")
            changed[seat] = True
        state["answers"][seat] = answer
        if not self.to_move(state):
            self._next(state)

    def _skip(self, state: State, rng: random.Random) -> None:
        self._next(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if not self.active_seats(state, list(range(len(state["scores"])))):
            self.finish_by_score(state, state["scores"], [])
        elif not self.to_move(state):
            self._next(state)

    def _next(self, state: State) -> None:
        correct = state["questions"][state["index"]]["correct"]
        for seat, answer in enumerate(state["answers"]):
            if answer == correct:
                state["scores"][seat] += 1
        state["history"].append({"answers": state["answers"], "correct": correct})
        state["answers"] = [None] * len(state["answers"])
        state["changed"] = [False] * len(state["answers"])
        state["index"] += 1
        if state["index"] >= len(state["questions"]):
            seats = self.active_seats(state, list(range(len(state["scores"]))))
            self.finish_by_score(state, state["scores"], seats)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        if state["result"]:
            return {**state, "total": len(state["questions"])}
        index = state["index"]
        questions = [dict(q) for q in state["questions"][: index + 1]]
        if index < len(questions):
            del questions[index]["correct"]
        # Only whether the others have answered, never what.
        answers = [
            answer if s == seat else (None if answer is None else -1)
            for s, answer in enumerate(state["answers"])
        ]
        return {**state, "questions": questions, "answers": answers, "total": len(state["questions"])}


RULES = Quiz()
