"""Story chain: everyone adds a sentence, seeing only the one before it.

The host may give the opening line; otherwise one comes from the bundled
list, of the chosen genre. Players write in turn (the order is drawn), each
round once. A writer sees only the previous sentence, or with
``see: "words"`` only its last few words. With ``secret: "on"`` every writer
also gets a secret word to work into the sentence. Once everyone has
written, the whole story is revealed with its authors (and their words).

With three or more players they then vote for the funniest sentence (not
their own); the writer with the most votes wins. Otherwise there is no
winner.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, int_field, text_field
from .content import LANGUAGES, load

# Read when the module is imported (in an executor), not in the event loop.
_OPENINGS: dict[str, dict[str, list[str]]] = load("story")
_WORDS: dict[str, list[str]] = load("sketch")

GENRES = ("any", "fairy", "crime", "horror", "scifi", "love")
MAX_LINE = 300
# With ``see: "words"`` the writer sees this many words of the previous line.
SEEN_WORDS = 4
# Voting needs this many players (with two, each could only vote for the other).
VOTE_PLAYERS = 3


class Story(GroupRules):
    """State: the lines written so far, the remaining turns and the votes."""

    info = GameInfo(
        id="story",
        min_players=2,
        max_players=12,
        kinds=("direct", "group", "wall"),
        options={
            "lang": LANGUAGES,
            "laps": (2, 1, 3, 4, 5),
            "see": ("sentence", "words"),
            "genre": GENRES,
            "secret": ("on", "off"),
            "vote": ("on", "off"),
        },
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
        options = {**self.default_options(), **options}
        order = list(range(players))
        rng.shuffle(order)
        turns = order * options["laps"]
        genre = options["genre"]
        openings = _OPENINGS[options["lang"]]
        pool = [line for lines in openings.values() for line in lines] if genre == "any" else openings[genre]
        words: list[str | None] = [None] * len(turns)
        if options["secret"] == "on":
            words = list(rng.sample(_WORDS[options["lang"]], len(turns)))
        return {
            "see": options["see"],
            "genre": genre,
            "opening": setup.get("opening") or rng.choice(pool),
            "lines": [],  # [{"seat", "text", "word"}, ...]
            "turns": turns,
            "words": words,  # the secret word of each turn (None: no words)
            "turn": 0,
            "voting": options["vote"] == "on" and players >= VOTE_PLAYERS,
            "phase": "write",
            "votes": {},  # str(seat) -> index of the line voted for
            "scores": [0] * players,
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        if state.get("phase") == "vote":
            return [seat for seat in self._voters(state) if str(seat) not in state["votes"]]
        return [state["turns"][state["turn"]]]

    def _voters(self, state: State) -> list[int]:
        """Return the seats that may vote: still playing and with a line to vote for."""
        seats = self.active_seats(state, sorted(set(state["turns"])))
        return [seat for seat in seats if any(line["seat"] != seat for line in state["lines"])]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        if state.get("phase") == "vote":
            index = int_field(move, "vote", 0, len(state["lines"]))
            if state["lines"][index]["seat"] == seat:
                raise IllegalMove("not your own sentence")
            state["votes"][str(seat)] = index
            if not self.to_move(state):
                self._tally(state)
            return
        words = state.get("words") or []
        word = words[state["turn"]] if state["turn"] < len(words) else None
        state["lines"].append({"seat": seat, "text": text_field(move, "text", MAX_LINE), "word": word})
        self._advance(state)

    def _advance(self, state: State) -> None:
        """Move on to the next writer still playing; after the last turn vote or finish."""
        while True:
            state["turn"] += 1
            if state["turn"] >= len(state["turns"]):
                self._written(state)
                return
            if state["turns"][state["turn"]] not in state["left"]:
                return

    def _written(self, state: State) -> None:
        if not state["lines"]:
            finish(state, None, "abandoned")
        elif state.get("voting") and len(self._voters(state)) >= 2:
            state["phase"] = "vote"
        else:
            finish(state, None, "story")

    def _tally(self, state: State) -> None:
        for index in state["votes"].values():
            state["scores"][state["lines"][index]["seat"]] += 1
        seats = self.active_seats(state, sorted(set(state["turns"])))
        self.finish_by_score(state, state["scores"], seats, "votes")

    def _skip(self, state: State, rng: random.Random) -> None:
        if state.get("phase") == "vote":
            self._tally(state)
        else:
            self._advance(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if not self.active_seats(state, sorted(set(state["turns"]))):
            finish(state, None, "abandoned")
        elif state.get("phase") == "vote":
            if not self.to_move(state):
                self._tally(state)
        elif state["turns"][state["turn"]] == seat:
            self._advance(state)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        base = {"turns": None, "words": None, "count": len(state["lines"]), "total": len(state["turns"])}
        if state["result"]:
            return {**state, **base}
        if state.get("phase") == "vote":
            # The story is revealed; of the votes only who has voted, except one's own.
            votes = {key: (value if key == str(seat) else -1) for key, value in state["votes"].items()}
            return {**state, **base, "votes": votes}
        writer = state["turns"][state["turn"]]
        previous = state["lines"][-1]["text"] if state["lines"] else state["opening"]
        seen = word = None
        if seat == writer:
            seen = previous
            if state["see"] == "words":
                words = previous.split()
                seen = ("… " if len(words) > SEEN_WORDS else "") + " ".join(words[-SEEN_WORDS:])
            word = (state.get("words") or [None] * len(state["turns"]))[state["turn"]]
        return {
            **base,
            "phase": "write",
            "see": state["see"],
            "genre": state.get("genre", "any"),
            "opening": None,
            # Who wrote so far, but not what.
            "lines": [{"seat": line["seat"], "text": None} for line in state["lines"]],
            "previous": seen,
            "word": word,
            "writer": writer,
            "first": not state["lines"],
            "upcoming": [s for s in state["turns"][state["turn"] + 1 :] if s not in state["left"]][:3],
            "voting": state.get("voting", False),
            "votes": {},
            "scores": state.get("scores"),
            "left": state["left"],
            "result": None,
        }


RULES = Story()
