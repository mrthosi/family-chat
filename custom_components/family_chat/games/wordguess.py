"""Word guessing: players take turns to guess a letter or the whole word.

Either the host gives a secret word (and only the others guess) or the words
come from the bundled list and everyone guesses. A right letter is worth a
point for each place it appears, solving the word a bonus. Every wrong guess
costs one of the shared lives; when they run out the word is lost, and with
the host's own word the host wins.
"""

from __future__ import annotations

import random
from typing import Any

from .base import GameInfo, GroupRules, IllegalMove, Move, State, finish, next_in_order, text_field
from .content import LANGUAGES, load

# Read when the module is imported (in an executor), not in the event loop.
_WORDS: dict[str, dict[str, list[str]]] = load("words")

ALPHABETS: dict[str, str] = {
    "en": "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    "hu": "AÁBCDEÉFGHIÍJKLMNOÓÖŐPQRSTUÚÜŰVWXYZ",
}
# Characters shown from the start.
SEPARATORS = " -"
SOLVE_BONUS = 3
MAX_WORD = 30


def normalize(text: str) -> str:
    """Upper-case a word and squeeze spaces."""
    return " ".join(text.split()).upper()


def letters_of(word: str) -> set[str]:
    """Return the letters of a word that have to be found."""
    return {ch for ch in word if ch not in SEPARATORS}


class WordGuess(GroupRules):
    """State: the words, guessed letters, lives, turn order and scores."""

    info = GameInfo(
        id="wordguess",
        min_players=2,
        max_players=12,
        kinds=("direct", "group", "wall"),
        options={"lang": LANGUAGES, "words": (3, 1, 5), "lives": (8, 6, 10)},
        lobby=True,
        setup={"word": False, "hint": False},
    )

    def check_setup(self, setup: dict[str, Any] | None, options: dict[str, Any]) -> dict[str, str]:
        result = super().check_setup(setup, options)
        if "word" in result:
            word = normalize(result["word"])
            alphabet = ALPHABETS[options["lang"]]
            if len(word) > MAX_WORD or len(letters_of(word)) < 2:
                raise IllegalMove("invalid word")
            if any(ch not in alphabet and ch not in SEPARATORS for ch in word):
                raise IllegalMove("invalid word")
            result["word"] = word
        elif "hint" in result:
            raise IllegalMove("a hint needs an own word")
        if len(result.get("hint", "")) > 60:
            raise IllegalMove("invalid hint")
        return result

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        return self.start(players, options, {}, rng)

    def start(
        self, players: int, options: dict[str, Any], setup: dict[str, str], rng: random.Random
    ) -> State:
        custom = "word" in setup
        if custom:
            words = [{"word": setup["word"], "hint": setup.get("hint") or None}]
            order = list(range(1, players))
        else:
            lists = _WORDS[options["lang"]]
            pool = [(hint, word) for hint, items in lists.items() for word in items]
            chosen: list[dict[str, Any]] = []
            seen: set[str] = set()
            while len(chosen) < options["words"]:
                hint, word = rng.choice(pool)
                if word not in seen:
                    seen.add(word)
                    chosen.append({"word": normalize(word), "hint": hint})
            words = chosen
            order = list(range(players))
        rng.shuffle(order)
        return {
            "lang": options["lang"],
            "custom": custom,
            "words": words,
            "round": 0,
            "order": order,
            "turn": 0,
            "guessed": [],
            "wrong": 0,
            "lives": options["lives"],
            "scores": [0] * players,
            "history": [],  # [{"word", "hint", "solved_by": seat or None}, ...]
            "last": None,  # the latest guess: {"seat", "letter" or "word", "hit": bool}
            "left": [],
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        if state["result"]:
            return []
        return [state["order"][state["turn"]]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        word = state["words"][state["round"]]["word"]
        if "letter" in move:
            letter = text_field(move, "letter", 1).upper()
            if letter not in ALPHABETS[state["lang"]]:
                raise IllegalMove("invalid letter")
            if letter in state["guessed"]:
                raise IllegalMove("already guessed")
            state["guessed"].append(letter)
            hits = word.count(letter)
            state["last"] = {"seat": seat, "letter": letter, "hit": hits > 0}
            if hits:
                state["scores"][seat] += hits
                if letters_of(word) <= set(state["guessed"]):
                    self._end_round(state, seat)
                    return
            else:
                state["wrong"] += 1
        else:
            guess = normalize(text_field(move, "word", 60))
            hit = guess == word
            state["last"] = {"seat": seat, "word": guess, "hit": hit}
            if hit:
                missing = sum(1 for ch in word if ch not in SEPARATORS and ch not in state["guessed"])
                state["scores"][seat] += missing + SOLVE_BONUS
                self._end_round(state, seat)
                return
            state["wrong"] += 1
        if state["wrong"] >= state["lives"]:
            self._end_round(state, None)
            return
        self._pass_turn(state)

    def _pass_turn(self, state: State) -> None:
        index = next_in_order(state["order"], state["turn"], state["left"])
        if index < 0:
            finish(state, None, "abandoned")
        else:
            state["turn"] = index

    def _skip(self, state: State, rng: random.Random) -> None:
        state["last"] = None
        self._pass_turn(state)

    def _dropped(self, state: State, seat: int, rng: random.Random) -> None:
        if (state["custom"] and seat == 0) or not self.active_seats(state, state["order"]):
            finish(state, None, "abandoned")
        elif state["order"][state["turn"]] == seat:
            self._pass_turn(state)

    def _end_round(self, state: State, solved_by: int | None) -> None:
        current = state["words"][state["round"]]
        state["history"].append({**current, "solved_by": solved_by})
        state["round"] += 1
        state["guessed"] = []
        state["wrong"] = 0
        if state["round"] < len(state["words"]):
            self._pass_turn(state)
            return
        guessers = self.active_seats(state, state["order"])
        if state["custom"] and solved_by is None:
            finish(state, 0, "hanged")
        else:
            self.finish_by_score(state, state["scores"], guessers)

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        done = state["round"] >= len(state["words"]) or state["result"] is not None
        current = None if done else state["words"][state["round"]]
        pattern = None
        if current is not None:
            pattern = [ch if ch in SEPARATORS or ch in state["guessed"] else None for ch in current["word"]]
        result = {
            **state,
            "words": None,
            "total": len(state["words"]),
            "pattern": pattern,
            "hint": current["hint"] if current else None,
            "alphabet": ALPHABETS[state["lang"]],
        }
        # The host of an own word knows it; everyone sees it once the game is over.
        if current is not None and (state["result"] or (state["custom"] and seat == 0)):
            result["word"] = current["word"]
        return result


RULES = WordGuess()
