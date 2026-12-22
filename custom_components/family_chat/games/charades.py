"""Say it, draw it, act it: explain words to your team against the clock.

With four or more players there are two teams, drawn by lot, that take turns;
inside a team the explainer changes every turn. With fewer players everyone
plays for themselves: the others guess, and the guesser and the explainer both
score. In a turn the explainer gets one word after the other and has a time
limit to get as many of them found as they can, in one of three ways:

* say: the explainer writes clues; the word itself and the forbidden words of
  the card (with any ending) are refused by the computer and cost a point;
* draw: the explainer draws on the canvas of draw and guess;
* act: everyone is in one room: only the explainer's screen shows the word,
  the others guess aloud and the explainer taps when it was found.

In "say" and "draw" the guessers type guesses. The explainer may pass a word.
With uneven teams the smaller team gets more time, in proportion.
"""

from __future__ import annotations

import copy
import random
import time
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, finish_team, text_field
from .content import LANGUAGES, load
from .sketch import MAX_POINTS, DrawGuess, simplify

# Read when the module is imported (in an executor), not in the event loop.
_CARDS: dict[str, list[dict[str, Any]]] = load("charades")

MODES = ("say", "draw", "act")
MAX_LOG = 40
MAX_TEXT = 200
TEAM_PLAYERS = 4  # from this many players on, two teams play


def clock() -> float:
    """Return the time now (Unix time)."""
    return time.time()


def stem(word: str) -> str:
    """Return the start of a simplified word that also matches its other forms."""
    return word if len(word) <= 4 else word[: max(4, (len(word) * 3 + 3) // 4)]


def forbidden_in(text: str, words: list[str]) -> bool:
    """Return whether a clue uses one of the words (in any form)."""
    tokens = [simplify(token) for token in text.split()]
    tokens = [token for token in tokens if token]
    joined = simplify(text)
    for word in words:
        parts = [simplify(part) for part in word.split()]
        parts = [part for part in parts if len(part) >= 3]
        if len(parts) > 1 and "".join(parts) in joined:
            return True
        for part in parts:
            start = stem(part)
            if any(token.startswith(start) for token in tokens):
                return True
    return False


class Charades(GroupRules):
    """State: teams, turn order, the current card and its log, and the scores."""

    info = GameInfo(
        id="charades",
        min_players=3,
        max_players=12,
        kinds=("group", "wall"),
        options={
            "lang": LANGUAGES,
            "mode": ("mix", *MODES),
            "time": (60, 45, 90, 120),
            "laps": (1, 2, 3),
        },
        lobby=True,
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        options = {**self.default_options(), **options}
        seats = list(range(players))
        rng.shuffle(seats)
        if players >= TEAM_PLAYERS:
            teams: list[list[int]] | None = [seats[: (players + 1) // 2], seats[(players + 1) // 2 :]]
            first, second = teams
            turns = []
            for index in range(options["laps"] * len(first)):
                turns += [first[index % len(first)], second[index % len(second)]]
        else:
            teams = None
            turns = seats * options["laps"]
        state: State = {
            "lang": options["lang"],
            "mode": options["mode"],
            "mix": rng.sample(MODES, len(MODES)),
            "time": options["time"],
            "teams": teams,
            "turns": turns,
            "turn": 0,
            "phase": "ready",  # ready: the explainer starts the turn; play
            "how": None,  # the way of this turn: say, draw or act
            "card": None,  # {"w", "t"}
            "used": [],
            "log": [],  # this turn: {"seat", "text"} clues and guesses, {"word", "by"/"pass"/"taboo"}
            "strokes": [],
            "epoch": 0,
            "points": 0,
            "deadline": 0.0,
            "scores": [0] * players,
            "team_scores": [0, 0],
            "history": [],  # [{"seat", "how", "found": [words], "missed": [words]}]
            "left": [],
            "result": None,
        }
        self._ready(state, rng)
        return state

    # -- teams and turns -----------------------------------------------------

    @staticmethod
    def explainer(state: State) -> int:
        """Return the seat that explains now."""
        return state["turns"][state["turn"]]

    @staticmethod
    def team_of(state: State, seat: int) -> int | None:
        """Return the team of a seat (None: no teams)."""
        if state["teams"] is None:
            return None
        return 0 if seat in state["teams"][0] else 1

    def guessers(self, state: State) -> list[int]:
        """Return the seats that guess in this turn."""
        explainer = self.explainer(state)
        team = self.team_of(state, explainer)
        seats = range(len(state["scores"])) if team is None else state["teams"][team]
        return [seat for seat in self.active_seats(state, list(seats)) if seat != explainer]

    def turn_time(self, state: State) -> int:
        """Return the time of this turn: the smaller team gets more, in proportion."""
        team = self.team_of(state, self.explainer(state))
        if team is None:
            return state["time"]
        sizes = [len(members) for members in state["teams"]]
        return round(state["time"] * max(sizes) / sizes[team])

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        explainer = self.explainer(state)
        if state["phase"] == "ready" or state["how"] == "act":
            return [explainer]
        return [explainer, *self.guessers(state)]

    def _ready(self, state: State, rng: random.Random) -> None:
        # Mixed: the three ways take turns, so every one of them comes up.
        mix = state["mix"]
        how = mix[state["turn"] % len(mix)] if state["mode"] == "mix" else state["mode"]
        state.update(phase="ready", how=how, card=None, log=[], strokes=[], points=0, deadline=0.0)
        state["epoch"] += 1

    def _deal(self, state: State, rng: random.Random) -> None:
        cards = _CARDS[state["lang"]]
        fresh = [index for index in range(len(cards)) if index not in state["used"]]
        if not fresh:
            state["used"] = []
            fresh = list(range(len(cards)))
        index = rng.choice(fresh)
        state["used"].append(index)
        state.update(card=dict(cards[index]), strokes=[], points=0)
        state["epoch"] += 1

    def _end_turn(self, state: State, rng: random.Random) -> None:
        entries = [entry for entry in state["log"] if "word" in entry]
        missed = [entry["word"] for entry in entries if "by" not in entry]
        if state["card"] is not None:
            missed.append(state["card"]["w"])
        if state["phase"] == "play":
            state["history"].append(
                {
                    "seat": self.explainer(state),
                    "how": state["how"],
                    "found": [entry["word"] for entry in entries if "by" in entry],
                    "missed": missed,
                }
            )
        while True:
            state["turn"] += 1
            if state["turn"] >= len(state["turns"]):
                state.update(phase="over", card=None, strokes=[], deadline=0.0)
                self._finish(state)
                return
            if self.explainer(state) not in state["left"]:
                break
        self._ready(state, rng)

    def _finish(self, state: State) -> None:
        if state["teams"] is None:
            self.finish_by_score(
                state, state["scores"], self.active_seats(state, list(range(len(state["scores"]))))
            )
            return
        a, b = state["team_scores"]
        if a == b:
            finish(state, None, "score")
        else:
            finish_team(state, state["teams"][0 if a > b else 1], "score")

    def _score(self, state: State, seat: int, points: int) -> None:
        team = self.team_of(state, seat)
        if team is None:
            state["scores"][seat] += points
        else:
            state["team_scores"][team] += points

    # -- moves ---------------------------------------------------------------

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        explainer = self.explainer(state)
        if state["phase"] == "ready":
            if move.get("start") is not True:
                raise IllegalMove("start the turn first")
            state["phase"] = "play"
            state["deadline"] = clock() + self.turn_time(state)
            self._deal(state, rng)
            return
        if seat == explainer:
            self._explain(state, move, rng)
        else:
            self._guess(state, seat, text_field(move, "guess", 60), rng)

    def _log(self, state: State, entry: dict[str, Any]) -> None:
        state["log"].append(entry)
        del state["log"][:-MAX_LOG]

    def _explain(self, state: State, move: Move, rng: random.Random) -> None:
        card = state["card"]
        explainer = self.explainer(state)
        how = state["how"]
        if move.get("pass") is True:
            self._log(state, {"word": card["w"], "pass": True})
            self._deal(state, rng)
        elif move.get("got") is True and how == "act":
            self._log(state, {"word": card["w"], "by": None})
            self._score(state, explainer, 1)
            self._deal(state, rng)
        elif "say" in move and how == "say":
            text = text_field(move, "say", MAX_TEXT)
            if forbidden_in(text, [card["w"], *card["t"]]):
                self._log(state, {"word": card["w"], "taboo": True})
                self._score(state, explainer, -1)
                self._deal(state, rng)
            else:
                self._log(state, {"seat": explainer, "text": text})
        elif how == "draw" and any(key in move for key in ("stroke", "undo", "clear")):
            self._draw(state, move)
        else:
            raise IllegalMove("invalid move")

    @staticmethod
    def _draw(state: State, move: Move) -> None:
        if move.get("clear") is True:
            state.update(strokes=[], points=0, epoch=state["epoch"] + 1)
        elif move.get("undo") is True:
            strokes = state["strokes"]
            while strokes:
                if strokes.pop().get("n"):
                    break
            state["points"] = sum(len(piece["p"]) for piece in strokes)
            state["epoch"] += 1
        else:
            if move.get("e") != state["epoch"]:
                return  # drawn for an earlier word or before an undo: drop it quietly
            piece = DrawGuess._check_piece(move["stroke"])
            if state["points"] + len(piece["p"]) > MAX_POINTS:
                raise IllegalMove("the drawing is full")
            state["strokes"].append(piece)
            state["points"] += len(piece["p"])

    def _guess(self, state: State, seat: int, text: str, rng: random.Random) -> None:
        if state["how"] == "act" or seat not in self.guessers(state):
            raise IllegalMove("not your guess")
        card = state["card"]
        if simplify(text) == simplify(card["w"]):
            self._log(state, {"word": card["w"], "by": seat})
            explainer = self.explainer(state)
            self._score(state, explainer, 1)
            if state["teams"] is None:
                self._score(state, seat, 1)
            self._deal(state, rng)
        else:
            self._log(state, {"seat": seat, "text": text})

    # -- time ----------------------------------------------------------------

    def deadline(self, state: State) -> float | None:
        """Return when the turn ends by itself (None: not running)."""
        if state["result"] or state["phase"] != "play":
            return None
        return state["deadline"]

    def timeout(self, state: State, rng: random.Random) -> State:
        """Return the state once the turn's time is up."""
        new = copy.deepcopy(state)
        if state["phase"] == "play" and clock() >= state["deadline"]:
            self._end_turn(new, rng)
        return new

    # -- leaving -------------------------------------------------------------

    def _skip(self, state: State, rng: random.Random) -> None:
        self._end_turn(state, rng)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        active = self.active_seats(state, list(range(len(state["scores"]))))
        teams = state["teams"]
        if len(active) < 2 or (teams and not all(self.active_seats(state, team) for team in teams)):
            self._finish(state)
        elif seat == self.explainer(state):
            self._end_turn(state, rng)

    # -- views ---------------------------------------------------------------

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        result: dict[str, Any] = {
            **state,
            "used": None,
            "turns": None,
            "explainer": None if state["result"] else self.explainer(state),
            "turn_no": min(state["turn"], len(state["turns"]) - 1) + 1,
            "turn_count": len(state["turns"]),
            "turn_time": None if state["result"] else self.turn_time(state),
            "remaining": max(0.0, state["deadline"] - clock()) if state["deadline"] else 0.0,
        }
        if state["result"]:
            return result
        # The card is the explainer's; with teams the other team sees it too (to keep watch).
        explainer = self.explainer(state)
        team = self.team_of(state, explainer)
        sees = seat == explainer or (
            seat is not None and team is not None and self.team_of(state, seat) != team
        )
        if not sees:
            result["card"] = None
        # A word stays secret in the log while it is still being guessed (it never is: a found,
        # passed or refused word is always replaced by the next card).
        return result


RULES = Charades()
