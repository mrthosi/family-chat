"""Who is the spy?: everyone knows the secret place, except the spy.

Players take turns to ask another player a question about the place; whoever
answers asks next. The spy does not know the place and tries to blend in;
on their turn the spy may instead guess the place (right: the spy wins,
wrong: the others win). After the question limit (or when the host calls
the vote) everyone votes for who they think the spy is. If the spy gets the
most votes, the spy still wins by naming the place; otherwise the others
win. If someone else gets the most votes, or it is a tie, the spy wins.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, finish_team, int_field, text_field
from .content import LANGUAGES, load

# Read when the module is imported (in an executor), not in the event loop.
_PLACES: dict[str, list[str]] = load("spy")

MAX_TEXT = 200


class Spy(GroupRules):
    """State: the place, the spy, the questions so far and the votes."""

    info = GameInfo(
        id="spy",
        min_players=3,
        max_players=12,
        kinds=("group", "wall"),
        options={"lang": LANGUAGES, "questions": (10, 6, 15, 20)},
        lobby=True,
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        places = _PLACES[options["lang"]]
        return {
            "seats": players,
            "places": places,
            "place": rng.randrange(len(places)),
            "spy": rng.randrange(players),
            "phase": "ask",  # ask, answer, vote, guess
            "asker": rng.randrange(players),
            "pending": None,  # {"from", "to", "text"}
            "log": [],  # [{"from", "to", "question", "answer"}, ...]
            "asked": 0,
            "limit": options["questions"],
            "votes": {},  # str(seat) -> seat voted for
            "accused": None,
            "guess": None,  # the place the spy named
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        phase = state["phase"]
        if phase == "ask":
            return [state["asker"]]
        if phase == "answer":
            return [state["pending"]["to"]]
        if phase == "guess":
            return [state["spy"]]
        return [seat for seat in self._active(state) if str(seat) not in state["votes"]]

    @staticmethod
    def _active(state: State) -> list[int]:
        return [seat for seat in range(state["seats"]) if seat not in state["left"]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        phase = state["phase"]
        if phase == "ask":
            if "guess" in move:
                if seat != state["spy"]:
                    raise IllegalMove("only the spy guesses the place")
                self._spy_guess(
                    state, int_field(move, "guess", 0, len(state["places"])), "spy_guessed", "spy_wrong"
                )
                return
            target = int_field(move, "to", 0, state["seats"])
            if target == seat or target in state["left"]:
                raise IllegalMove("invalid player")
            state["pending"] = {"from": seat, "to": target, "text": text_field(move, "ask", MAX_TEXT)}
            state["phase"] = "answer"
        elif phase == "answer":
            pending = state["pending"]
            state["log"].append(
                {
                    **{k: pending[k] for k in ("from", "to")},
                    "question": pending["text"],
                    "answer": text_field(move, "answer", MAX_TEXT),
                }
            )
            state["pending"] = None
            state["asked"] += 1
            state["asker"] = seat
            state["phase"] = "vote" if state["asked"] >= state["limit"] else "ask"
        elif phase == "vote":
            target = int_field(move, "vote", 0, state["seats"])
            if target == seat:
                raise IllegalMove("not yourself")
            state["votes"][str(seat)] = target
            if not self.to_move(state):
                self._tally(state)
        else:  # guess: the spy was caught and names the place
            self._spy_guess(
                state, int_field(move, "guess", 0, len(state["places"])), "spy_guessed", "spy_caught"
            )

    def _spy_guess(self, state: State, place: int, right: str, wrong: str) -> None:
        state["guess"] = place
        if place == state["place"]:
            finish_team(state, [state["spy"]], right)
        else:
            finish_team(state, [seat for seat in range(state["seats"]) if seat != state["spy"]], wrong)

    def _tally(self, state: State) -> None:
        counts: dict[int, int] = {}
        for target in state["votes"].values():
            counts[target] = counts.get(target, 0) + 1
        best = max(counts.values(), default=0)
        top = [seat for seat, count in counts.items() if count == best]
        if len(top) == 1 and top[0] == state["spy"]:
            state["accused"] = top[0]
            state["phase"] = "guess"
        else:
            state["accused"] = top[0] if len(top) == 1 else None
            finish_team(state, [state["spy"]], "spy_escaped")

    def _skip(self, state: State, rng: random.Random) -> None:
        phase = state["phase"]
        if phase in ("ask", "answer"):
            state["pending"] = None
            state["phase"] = "vote"
        elif phase == "vote":
            self._tally(state)
        else:
            finish_team(state, [seat for seat in range(state["seats"]) if seat != state["spy"]], "spy_caught")

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if seat == state["spy"]:
            finish(state, None, "abandoned")
            return
        if len(self._active(state)) < 2:
            finish(state, None, "abandoned")
            return
        phase = state["phase"]
        pending = state["pending"]
        if phase == "answer" and pending["to"] == seat:
            state["pending"] = None
            state["phase"] = "ask"
        elif (
            phase in ("ask", "answer")
            and state["asker"] == seat
            and (pending is None or pending["from"] == seat)
        ):
            state["pending"] = None
            state["phase"] = "ask"
            active = self._active(state)
            state["asker"] = next((s for s in active if s > seat), active[0])
        elif phase == "vote" and not self.to_move(state):
            self._tally(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        if state["result"]:
            return state
        spy = seat == state["spy"]
        votes = {key: (value if key == str(seat) else -1) for key, value in state["votes"].items()}
        return {
            **state,
            "place": None if spy or seat is None else state["place"],
            "spy": state["spy"] if spy or state["phase"] == "guess" else None,
            "votes": votes,
        }


RULES = Spy()
