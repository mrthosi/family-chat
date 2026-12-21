"""Draw and guess (sketch): one player draws a word, the others guess it.

Players take turns to draw (the order is drawn, every player draws once a
round). The drawer picks one of three words (or types an own one) and draws
it on a shared canvas while the others type guesses. The faster a guesser
finds the word, the more points; the drawer earns points for every player
who finds it. A drawing has a time limit; at half and three quarters of the
time a letter of the word is shown as a hint.

Strokes arrive as small pieces while the drawer draws, so the others see the
picture grow. Coordinates are integers on a 1000 x 1000 canvas.
"""

from __future__ import annotations

import copy
import random
import re
import time
from typing import Any
import unicodedata

from .base import GameInfo, GroupRules, IllegalMove, Move, State, int_field, text_field
from .content import LANGUAGES, load

# Read when the module is imported (in an executor), not in the event loop.
_WORDS: dict[str, list[str]] = load("sketch")


def clock() -> float:
    """Return the time now (Unix time)."""
    return time.time()


CHOICES = 3
PICK_SECONDS = 30
COLORS = 10  # palette indexes; the palette itself is the client's
MAX_WIDTH = 80
SIZE = 1000
MAX_PIECE = 400  # numbers (x, y pairs) in one piece of a stroke
MAX_POINTS = 30000  # numbers in one drawing
MAX_WORD = 30
# Hints: at these parts of the time one more letter is shown, if the word has
# at least this many letters.
HINTS = ((0.5, 4), (0.75, 7))
GUESS_POINTS = (5, 4, 3)  # the first, second, third guesser; later ones get the last
MIN_GUESS_POINTS = 2
DRAWER_POINTS = 2  # for every guesser who finds the word


def simplify(text: str) -> str:
    """Return text for comparing guesses: no case, accents, spaces or punctuation."""
    decomposed = unicodedata.normalize("NFKD", text.casefold())
    return re.sub(r"[\W_]+", "", "".join(ch for ch in decomposed if not unicodedata.combining(ch)))


def distance(a: str, b: str) -> int:
    """Return the edit distance of two short strings."""
    previous = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        current = [i]
        for j, cb in enumerate(b, 1):
            current.append(min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (ca != cb)))
        previous = current
    return previous[-1]


def letter_places(word: str) -> list[int]:
    """Return the indexes of the letters of a word (not spaces or dashes)."""
    return [index for index, ch in enumerate(word) if ch.isalnum()]


class DrawGuess(GroupRules):
    """State: the turn order, the current word and drawing, guesses and scores."""

    info = GameInfo(
        id="sketch",
        min_players=2,
        max_players=12,
        kinds=("direct", "group", "wall"),
        options={"lang": LANGUAGES, "laps": (1, 2, 3), "time": (90, 60, 120, 180)},
        lobby=True,
    )

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        order = list(range(players))
        rng.shuffle(order)
        state: State = {
            "lang": options["lang"],
            "time": options["time"],
            "turns": order * options["laps"],
            "turn": 0,
            "phase": "pick",
            "choices": [],
            "word": None,
            "used": [],
            "strokes": [],  # [{"c", "w", "p": [x, y, ...], "n": starts a stroke}, ...]
            "epoch": 0,  # changes when strokes are removed (undo, clear)
            "points": 0,
            "guesses": [],  # [{"seat", "text", "close"} or {"seat", "ok": True}, ...]
            "solved": [],
            "hints": 0,
            "hint_order": [],
            "started": 0.0,
            "deadline": 0.0,
            "scores": [0] * players,
            "last": None,  # the previous drawing: {"word", "drawer", "solved", "strokes"}
            "left": [],
            "result": None,
        }
        self._begin_pick(state, rng)
        return state

    # -- turns ---------------------------------------------------------------

    @staticmethod
    def drawer(state: State) -> int:
        """Return the seat that draws now."""
        return state["turns"][state["turn"]]

    def players(self, state: State) -> list[int]:
        """Return the seats still playing."""
        return self.active_seats(state, sorted(set(state["turns"])))

    def guessers(self, state: State) -> list[int]:
        """Return the seats still playing that guess this drawing."""
        drawer = self.drawer(state)
        return [seat for seat in self.players(state) if seat != drawer]

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        drawer = self.drawer(state)
        if state["phase"] == "pick":
            return [drawer]
        return [drawer, *[seat for seat in self.guessers(state) if seat not in state["solved"]]]

    def _begin_pick(self, state: State, rng: random.Random) -> None:
        words = [word for word in _WORDS[state["lang"]] if word not in state["used"]]
        if len(words) < CHOICES:
            state["used"] = []
            words = list(_WORDS[state["lang"]])
        state.update(
            phase="pick",
            choices=rng.sample(words, CHOICES),
            word=None,
            strokes=[],
            points=0,
            guesses=[],
            solved=[],
            hints=0,
            hint_order=[],
            started=clock(),
            deadline=clock() + PICK_SECONDS,
        )

    def _begin_draw(self, state: State, word: str, rng: random.Random) -> None:
        places = letter_places(word)
        rng.shuffle(places)
        state["used"].append(word)
        state.update(
            phase="draw",
            choices=[],
            word=word,
            epoch=state["epoch"] + 1,
            hint_order=places,
            started=clock(),
            deadline=clock() + state["time"],
        )

    def _end_round(self, state: State, rng: random.Random) -> None:
        drawer = self.drawer(state)
        if state["word"] is not None:
            state["last"] = {
                "word": state["word"],
                "drawer": drawer,
                "solved": list(state["solved"]),
                "strokes": state["strokes"],
            }
        while True:
            state["turn"] += 1
            if state["turn"] >= len(state["turns"]):
                state.update(phase="over", strokes=[], deadline=0.0, word=None, choices=[])
                self.finish_by_score(state, state["scores"], self.players(state))
                return
            if self.drawer(state) not in state["left"]:
                break
        self._begin_pick(state, rng)

    # -- moves ---------------------------------------------------------------

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        drawer = self.drawer(state)
        if state["phase"] == "pick":
            if "word" in move:
                word = " ".join(text_field(move, "word", MAX_WORD).split())
                if len(letter_places(word)) < 2:
                    raise IllegalMove("invalid word")
            else:
                word = state["choices"][int_field(move, "pick", 0, len(state["choices"]))]
            self._begin_draw(state, word, rng)
        elif seat == drawer:
            self._drawer_move(state, move, rng)
        else:
            self._guess(state, seat, text_field(move, "guess", 60), rng)

    def _drawer_move(self, state: State, move: Move, rng: random.Random) -> None:
        if move.get("end") is True:
            self._end_round(state, rng)
        elif move.get("clear") is True:
            state.update(strokes=[], points=0, epoch=state["epoch"] + 1)
        elif move.get("undo") is True:
            strokes = state["strokes"]
            while strokes:
                if strokes.pop().get("n"):
                    break
            state["points"] = sum(len(piece["p"]) for piece in strokes)
            state["epoch"] += 1
        elif "stroke" in move:
            if move.get("e") != state["epoch"]:
                return  # drawn before an undo or a clear: drop it quietly
            piece = self._check_piece(move["stroke"])
            if state["points"] + len(piece["p"]) > MAX_POINTS:
                raise IllegalMove("the drawing is full")
            state["strokes"].append(piece)
            state["points"] += len(piece["p"])
        else:
            raise IllegalMove("invalid move")

    @staticmethod
    def _check_piece(stroke: Any) -> dict[str, Any]:
        if not isinstance(stroke, dict):
            raise IllegalMove("invalid stroke")
        color = int_field(stroke, "c", 0, COLORS)
        width = int_field(stroke, "w", 1, MAX_WIDTH + 1)
        points = stroke.get("p")
        if (
            not isinstance(points, list)
            or not 2 <= len(points) <= MAX_PIECE
            or len(points) % 2
            or not all(isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= SIZE for v in points)
        ):
            raise IllegalMove("invalid stroke")
        return {"c": color, "w": width, "p": points, "n": stroke.get("n") is True}

    def _guess(self, state: State, seat: int, text: str, rng: random.Random) -> None:
        guess, word = simplify(text), simplify(state["word"])
        if guess == word:
            rank = len(state["solved"])
            state["scores"][seat] += GUESS_POINTS[rank] if rank < len(GUESS_POINTS) else MIN_GUESS_POINTS
            state["scores"][self.drawer(state)] += DRAWER_POINTS
            state["solved"].append(seat)
            state["guesses"].append({"seat": seat, "ok": True})
            if set(self.guessers(state)) <= set(state["solved"]):
                self._end_round(state, rng)
            return
        close = len(word) >= 4 and distance(guess, word) == 1
        state["guesses"].append({"seat": seat, "text": text, "close": close})
        del state["guesses"][:-50]

    # -- time ----------------------------------------------------------------

    def _hint_times(self, state: State) -> list[float]:
        """Return when the hints of the current word are due."""
        letters = len(state["hint_order"])
        return [state["started"] + part * state["time"] for part, length in HINTS if letters >= length]

    def deadline(self, state: State) -> float | None:
        """Return when the game has to move on by itself (None: never)."""
        if state["result"]:
            return None
        if state["phase"] == "draw":
            due = self._hint_times(state)[state["hints"] :]
            if due:
                return min(due[0], state["deadline"])
        return state["deadline"]

    def timeout(self, state: State, rng: random.Random) -> State:
        """Return the state once the deadline has passed."""
        new = copy.deepcopy(state)
        if clock() >= state["deadline"]:
            if state["phase"] == "pick":
                self._begin_draw(new, rng.choice(state["choices"]), rng)
            else:
                self._end_round(new, rng)
        else:
            new["hints"] = state["hints"] + 1
        return new

    # -- leaving -------------------------------------------------------------

    def _skip(self, state: State, rng: random.Random) -> None:
        self._end_round(state, rng)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if len(self.players(state)) < 2:
            self.finish_by_score(state, state["scores"], self.players(state))
        elif seat == self.drawer(state) or (
            state["phase"] == "draw" and set(self.guessers(state)) <= set(state["solved"])
        ):
            self._end_round(state, rng)

    # -- views ---------------------------------------------------------------

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        result: dict[str, Any] = {
            **state,
            "turns": None,
            "drawer": None if state["result"] else self.drawer(state),
            "round": min(state["turn"], len(state["turns"]) - 1) // max(1, len(set(state["turns"]))) + 1,
            "rounds": len(state["turns"]) // max(1, len(set(state["turns"]))),
            "remaining": max(0.0, state["deadline"] - clock()) if state["deadline"] else 0.0,
            "hint_order": None,
            "used": None,
            "pattern": None,
        }
        # The previous drawing is shown between turns and at the end.
        if state["last"] is not None and state["phase"] == "draw":
            result["last"] = {**state["last"], "strokes": None}
        if state["result"]:
            return result
        drawer = self.drawer(state)
        if seat != drawer:
            result["choices"] = None
        word = state["word"]
        if word is not None:
            shown = set(state["hint_order"][: state["hints"]])
            result["pattern"] = [
                ch if not ch.isalnum() or index in shown else None for index, ch in enumerate(word)
            ]
            if seat != drawer and seat not in state["solved"]:
                result["word"] = None
        # Only the guesser sees that a guess was close.
        result["guesses"] = [
            guess if guess.get("seat") == seat or not guess.get("close") else {**guess, "close": False}
            for guess in state["guesses"]
        ]
        return result


RULES = DrawGuess()
