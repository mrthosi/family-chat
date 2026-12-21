"""Team quiz: two teams answer the same questions, each team with one answer.

The players are split into two teams by lot. Team members talk in their own
team chat and pick an answer; the team's answer is locked once more than
half of its members (still playing) pick the same one. When both teams have
locked in (or the host skips), the right answer is shown and a right team
answer is worth a point. With an odd number of players the smaller team can
get the computer as a helper (``helper: "on"``): it strikes out two wrong
answers of every question (a "50:50"), so it helps but never misleads.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, finish_team, int_field, text_field
from .content import LANGUAGES, load
from .quiz import TOPICS

_CONTENT = load("quiz")

HELPER_REMOVES = 2
MAX_CHAT = 60


class TeamQuiz(GroupRules):
    """State: the questions, the teams, their picks and chats, and the scores."""

    info = GameInfo(
        id="teamquiz",
        min_players=2,
        max_players=12,
        kinds=("direct", "group", "wall"),
        options={
            "lang": LANGUAGES,
            "questions": (10, 5, 15),
            "topic": ("mixed", *TOPICS),
            "helper": ("on", "off"),
        },
        lobby=True,
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        options = {**self.default_options(), **options}
        pool = [q for q in _CONTENT["questions"] if options["topic"] == "mixed" or q["t"] == options["topic"]]
        questions = []
        for item in rng.sample(pool, min(options["questions"], len(pool))):
            text, right, *wrong = item[options["lang"]]
            answers = [right, *wrong]
            rng.shuffle(answers)
            questions.append(
                {"topic": item["t"], "text": text, "answers": answers, "correct": answers.index(right)}
            )
        seats = list(range(players))
        rng.shuffle(seats)
        teams = [sorted(seats[: (players + 1) // 2]), sorted(seats[(players + 1) // 2 :])]
        # The computer helps the smaller team when the teams are uneven.
        helped = 1 if options["helper"] == "on" and len(teams[0]) != len(teams[1]) else None
        state: State = {
            "teams": teams,
            "helped": helped,
            "questions": questions,
            "index": 0,
            "picks": {},  # str(seat) -> answer index, for the current question
            "locked": [None, None],  # each team's locked answer
            "hint": None,  # the wrong answers the computer struck out for the helped team
            "history": [],  # [{"locked": [...], "correct": n}, ...]
            "chat": [[], []],  # each team's messages: {"seat", "text"}
            "scores": [0, 0],
            "left": [],
            "result": None,
        }
        self._new_hint(state, rng)
        return state

    def _new_hint(self, state: State, rng: random.Random) -> None:
        if state["helped"] is None:
            state["hint"] = None
            return
        question = state["questions"][state["index"]]
        wrong = [i for i in range(len(question["answers"])) if i != question["correct"]]
        state["hint"] = sorted(rng.sample(wrong, min(HELPER_REMOVES, len(wrong) - 1)))

    @staticmethod
    def team_of(state: State, seat: int) -> int:
        """Return the team (0 or 1) of a seat."""
        return 0 if seat in state["teams"][0] else 1

    def members(self, state: State, team: int) -> list[int]:
        """Return the members of a team still playing."""
        return self.active_seats(state, state["teams"][team])

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [
            seat
            for team in (0, 1)
            if state["locked"][team] is None
            for seat in self.members(state, team)
            if str(seat) not in state["picks"]
        ]

    def require_turn(self, state: State, seat: int) -> None:
        """Members of a team still choosing may change their pick; everyone may chat."""
        if self.outcome(state) is not None:
            raise IllegalMove("the game is over")
        if seat in state["left"]:
            raise IllegalMove("you have left")

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        team = self.team_of(state, seat)
        if "say" in move:
            chat = state["chat"][team]
            chat.append({"seat": seat, "text": text_field(move, "say", 200)})
            del chat[:-MAX_CHAT]
            return
        if state["locked"][team] is not None:
            raise IllegalMove("your team has answered")
        question = state["questions"][state["index"]]
        answer = int_field(move, "answer", 0, len(question["answers"]))
        if team == state["helped"] and isinstance(state["hint"], list) and answer in state["hint"]:
            raise IllegalMove("the computer struck out that answer")
        state["picks"][str(seat)] = answer
        self._check_lock(state, team, rng)

    def _check_lock(self, state: State, team: int, rng: random.Random) -> None:
        members = self.members(state, team)
        if members and state["locked"][team] is None:
            self._lock_majority(state, team, members)
        if all(state["locked"][t] is not None or not self.members(state, t) for t in (0, 1)):
            self._next(state, rng)

    @staticmethod
    def _lock_majority(state: State, team: int, members: list[int]) -> None:
        counts: dict[int, int] = {}
        for seat in members:
            pick = state["picks"].get(str(seat))
            if pick is not None:
                counts[pick] = counts.get(pick, 0) + 1
        for answer, count in counts.items():
            if count * 2 > len(members):
                state["locked"][team] = answer

    def _next(self, state: State, rng: random.Random) -> None:
        correct = state["questions"][state["index"]]["correct"]
        for team in (0, 1):
            if state["locked"][team] == correct:
                state["scores"][team] += 1
        state["history"].append({"locked": list(state["locked"]), "correct": correct})
        state["index"] += 1
        state["picks"] = {}
        state["locked"] = [None, None]
        if state["index"] >= len(state["questions"]):
            self._finish(state)
        else:
            self._new_hint(state, rng)

    def _finish(self, state: State) -> None:
        a, b = state["scores"]
        if a == b:
            finish(state, None, "score")
        else:
            finish_team(state, state["teams"][0 if a > b else 1], "score")

    def _skip(self, state: State, rng: random.Random) -> None:
        self._next(state, rng)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        state["picks"].pop(str(seat), None)
        if not self.members(state, 0) and not self.members(state, 1):
            finish(state, None, "abandoned")
            return
        members = self.members(state, self.team_of(state, seat))
        if members and state["locked"][self.team_of(state, seat)] is None:
            self._lock_majority(state, self.team_of(state, seat), members)
        if all(state["locked"][t] is not None or not self.members(state, t) for t in (0, 1)):
            self._next(state, rng)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        if state["result"]:
            return {**state, "total": len(state["questions"])}
        team = None if seat is None else self.team_of(state, seat)
        index = state["index"]
        questions = [dict(q) for q in state["questions"][: index + 1]]
        del questions[index]["correct"]
        mine = state["teams"][team] if team is not None else []
        return {
            **state,
            "questions": questions,
            "total": len(state["questions"]),
            "team": team,
            # Only one's own team's picks, chat and hint; of the other team only whether it has answered.
            "picks": {key: value for key, value in state["picks"].items() if int(key) in mine},
            "locked": [
                value if t == team or value is None else -1 for t, value in enumerate(state["locked"])
            ],
            "chat": state["chat"][team] if team is not None else [],
            "hint": state["hint"] if team is not None and team == state["helped"] else None,
        }


RULES = TeamQuiz()
