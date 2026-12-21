"""Unit tests of the game rules (no Home Assistant needed)."""

from __future__ import annotations

import random

import pytest

from custom_components.family_chat.games import GAMES, load_rules
from custom_components.family_chat.games.base import IllegalMove
from custom_components.family_chat.games.battleship import (
    FLEET,
    RULES as BATTLESHIP,
    random_fleet,
    validate_fleet,
)
from custom_components.family_chat.games.chess import RULES as CHESS, Chess, legal_moves
from custom_components.family_chat.games.connect4 import RULES as CONNECT4
from custom_components.family_chat.games.dots import RULES as DOTS
from custom_components.family_chat.games.reversi import RULES as REVERSI
from custom_components.family_chat.games.rps import RULES as RPS
from custom_components.family_chat.games.tictactoe import RULES as TICTACTOE

RNG = random.Random(1)


def play(rules, state, moves):
    """Apply (seat, move) pairs."""
    for seat, move in moves:
        state = rules.apply(state, seat, move, RNG)
    return state


def test_registry_loads_only_requested() -> None:
    rules = load_rules(["chess", "rps"])
    assert set(rules) == {"chess", "rps"}
    assert set(load_rules(list(GAMES))) == set(GAMES)
    for game_id, rule in load_rules(list(GAMES)).items():
        assert rule.info.id == game_id
        assert rule.info.min_players <= 3 and rule.info.max_players >= 2


def test_options() -> None:
    assert TICTACTOE.check_options(None) == {"size": 3}
    assert TICTACTOE.check_options({"size": 15}) == {"size": 15}
    with pytest.raises(IllegalMove):
        TICTACTOE.check_options({"size": 4})
    with pytest.raises(IllegalMove):
        TICTACTOE.check_options({"colour": 1})


# -- tic-tac-toe ---------------------------------------------------------------


def test_tictactoe_win_and_turns() -> None:
    state = TICTACTOE.new_state(2, {"size": 3}, RNG)
    with pytest.raises(IllegalMove):
        TICTACTOE.apply(state, 1, {"row": 0, "col": 0}, RNG)
    state = play(
        TICTACTOE,
        state,
        [
            (0, {"row": 0, "col": 0}),
            (1, {"row": 1, "col": 0}),
            (0, {"row": 0, "col": 1}),
            (1, {"row": 1, "col": 1}),
        ],
    )
    with pytest.raises(IllegalMove):
        TICTACTOE.apply(state, 0, {"row": 1, "col": 1}, RNG)
    state = TICTACTOE.apply(state, 0, {"row": 0, "col": 2}, RNG)
    assert TICTACTOE.outcome(state).winner == 0
    assert state["line"] == [[0, 0], [0, 1], [0, 2]]
    assert TICTACTOE.to_move(state) == []
    with pytest.raises(IllegalMove):
        TICTACTOE.apply(state, 1, {"row": 2, "col": 2}, RNG)


def test_tictactoe_draw_and_bad_input() -> None:
    state = TICTACTOE.new_state(2, {"size": 3}, RNG)
    for bad in ({"row": 3, "col": 0}, {"row": "0", "col": 0}, {"row": True, "col": 0}, {}):
        with pytest.raises(IllegalMove):
            TICTACTOE.apply(state, 0, bad, RNG)
    cells = [(0, 0), (0, 1), (0, 2), (1, 1), (1, 0), (1, 2), (2, 1), (2, 0), (2, 2)]
    state = play(TICTACTOE, state, [(i % 2, {"row": r, "col": c}) for i, (r, c) in enumerate(cells)])
    outcome = TICTACTOE.outcome(state)
    assert outcome.winner is None
    assert outcome.reason == "full"


def test_gomoku_needs_five() -> None:
    state = TICTACTOE.new_state(2, {"size": 15}, RNG)
    moves = []
    for i in range(4):
        moves += [(0, {"row": 7, "col": i}), (1, {"row": 0, "col": i})]
    state = play(TICTACTOE, state, moves)
    assert TICTACTOE.outcome(state) is None
    state = TICTACTOE.apply(state, 0, {"row": 7, "col": 4}, RNG)
    assert TICTACTOE.outcome(state).winner == 0


# -- connect four --------------------------------------------------------------


def test_connect4_gravity_and_diagonal() -> None:
    state = CONNECT4.new_state(2, {}, RNG)
    state = CONNECT4.apply(state, 0, {"col": 0}, RNG)
    assert state["board"][5][0] == 0
    # Build a diagonal for seat 0: (5,0) (4,1) (3,2) (2,3)
    state = play(
        CONNECT4,
        state,
        [
            (1, {"col": 1}),
            (0, {"col": 1}),
            (1, {"col": 2}),
            (0, {"col": 2}),
            (1, {"col": 3}),
            (0, {"col": 2}),
            (1, {"col": 3}),
            (0, {"col": 3}),
            (1, {"col": 6}),
        ],
    )
    assert CONNECT4.outcome(state) is None
    state = CONNECT4.apply(state, 0, {"col": 3}, RNG)
    assert CONNECT4.outcome(state).winner == 0


def test_connect4_full_column() -> None:
    state = CONNECT4.new_state(2, {}, RNG)
    state = play(CONNECT4, state, [(i % 2, {"col": 0}) for i in range(6)])
    with pytest.raises(IllegalMove):
        CONNECT4.apply(state, 0, {"col": 0}, RNG)


# -- reversi -------------------------------------------------------------------


def test_reversi_opening() -> None:
    state = REVERSI.new_state(2, {}, RNG)
    view = REVERSI.view(state, 0)
    assert sorted(map(tuple, view["moves"])) == [(2, 3), (3, 2), (4, 5), (5, 4)]
    assert REVERSI.view(state, 1)["moves"] == []
    with pytest.raises(IllegalMove):
        REVERSI.apply(state, 0, {"row": 0, "col": 0}, RNG)
    state = REVERSI.apply(state, 0, {"row": 2, "col": 3}, RNG)
    assert state["board"][3][3] == 0
    assert REVERSI.counts(state) == [4, 1]
    assert state["turn"] == 1


def test_reversi_pass_and_end() -> None:
    state = REVERSI.new_state(2, {}, RNG)
    board = [[0] * 8 for _ in range(8)]
    board[0][0] = None
    board[0][1] = 1
    board[7][7] = None
    state["board"] = board
    # Seat 0 plays (0,0)? It is adjacent to a white disc at (0,1) but no seat 0 disc behind... (0,2) is 0.
    state = REVERSI.apply(state, 0, {"row": 0, "col": 0}, RNG)
    # Neither side can play (7,7) since there are no discs of seat 1 left.
    assert REVERSI.outcome(state).winner == 0


# -- dots and boxes ------------------------------------------------------------


def test_dots_extra_turn_on_box() -> None:
    state = DOTS.new_state(2, {"size": 3}, RNG)
    state = play(
        DOTS,
        state,
        [
            (0, {"dir": "h", "row": 0, "col": 0}),
            (1, {"dir": "h", "row": 1, "col": 0}),
            (0, {"dir": "v", "row": 0, "col": 0}),
        ],
    )
    assert state["turn"] == 1
    state = DOTS.apply(state, 1, {"dir": "v", "row": 0, "col": 1}, RNG)
    assert state["boxes"][0][0] == 1
    assert state["scores"] == [0, 1]
    assert state["turn"] == 1  # moves again
    with pytest.raises(IllegalMove):
        DOTS.apply(state, 1, {"dir": "v", "row": 0, "col": 1}, RNG)
    with pytest.raises(IllegalMove):
        DOTS.apply(state, 1, {"dir": "x", "row": 0, "col": 1}, RNG)


def test_dots_full_game_ends() -> None:
    state = DOTS.new_state(2, {"size": 3}, RNG)
    lines = [("h", r, c) for r in range(4) for c in range(3)] + [
        ("v", r, c) for r in range(3) for c in range(4)
    ]
    for kind, r, c in lines:
        seat = DOTS.to_move(state)[0]
        state = DOTS.apply(state, seat, {"dir": kind, "row": r, "col": c}, RNG)
    assert sum(state["scores"]) == 9
    assert DOTS.outcome(state) is not None


# -- rock, paper, scissors -----------------------------------------------------


def test_rps_hidden_and_best_of() -> None:
    state = RPS.new_state(2, {"rounds": 3}, RNG)
    state = RPS.apply(state, 0, {"choice": "rock"}, RNG)
    assert RPS.to_move(state) == [1]
    assert RPS.view(state, 1)["picks"] == ["hidden", None]
    assert RPS.view(state, 0)["picks"] == ["rock", None]
    with pytest.raises(IllegalMove):
        RPS.apply(state, 0, {"choice": "paper"}, RNG)
    state = RPS.apply(state, 1, {"choice": "rock"}, RNG)  # tie
    assert state["scores"] == [0, 0]
    assert RPS.to_move(state) == [0, 1]
    state = play(RPS, state, [(0, {"choice": "paper"}), (1, {"choice": "rock"})])
    assert state["scores"] == [1, 0]
    state = play(RPS, state, [(1, {"choice": "scissors"}), (0, {"choice": "paper"})])
    state = play(RPS, state, [(1, {"choice": "scissors"}), (0, {"choice": "paper"})])
    assert RPS.outcome(state).winner == 1
    with pytest.raises(IllegalMove):
        RPS.apply(RPS.new_state(2, {"rounds": 1}, RNG), 0, {"choice": "lizard"}, RNG)


# -- battleship ----------------------------------------------------------------


def test_battleship_random_fleets_are_valid() -> None:
    rng = random.Random(7)
    for _ in range(50):
        validate_fleet([[list(c) for c in ship] for ship in random_fleet(rng)])


def test_battleship_placement_rules() -> None:
    good = [
        [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
        [[2, 0], [2, 1], [2, 2], [2, 3]],
        [[4, 0], [4, 1], [4, 2]],
        [[6, 0], [6, 1], [6, 2]],
        [[8, 0], [9, 0]],
    ]
    validate_fleet(good)
    touching = [*good[:4], [[1, 5], [1, 6]]]  # corner of the 5-long ship
    with pytest.raises(IllegalMove):
        validate_fleet(touching)
    bent = [*good[:4], [[8, 0], [9, 1]]]
    with pytest.raises(IllegalMove):
        validate_fleet(bent)
    with pytest.raises(IllegalMove):
        validate_fleet(good[:4])
    with pytest.raises(IllegalMove):
        validate_fleet([*good[:4], [[8, 0], [8, 10]]])


def test_battleship_game_and_secrecy() -> None:
    state = BATTLESHIP.new_state(2, {}, RNG)
    assert BATTLESHIP.to_move(state) == [0, 1]
    with pytest.raises(IllegalMove):
        BATTLESHIP.apply(state, 0, {"action": "fire", "row": 0, "col": 0}, RNG)
    state = BATTLESHIP.apply(state, 0, {"action": "random"}, RNG)
    state = BATTLESHIP.apply(state, 1, {"action": "random"}, RNG)
    assert BATTLESHIP.to_move(state) == [0]
    # The opponent's fleet is hidden until sunk.
    view = BATTLESHIP.view(state, 0)
    assert len(view["fleets"][0]) == len(FLEET)
    assert view["fleets"][1] == []
    targets = [cell for ship in state["fleets"][1] for cell in ship["cells"]]
    misses = [[r, c] for r in range(10) for c in range(10) if [r, c] not in state["fleets"][0][0]["cells"]]
    for target in targets:
        state = BATTLESHIP.apply(state, 0, {"action": "fire", "row": target[0], "col": target[1]}, RNG)
        if BATTLESHIP.outcome(state):
            break
        assert BATTLESHIP.view(state, 0)["fleets"][1] == [s for s in state["fleets"][1] if s["sunk"]]
        # Seat 1 misses into its own empty sea... fire somewhere it has not fired.
        r, c = misses.pop()
        state = BATTLESHIP.apply(state, 1, {"action": "fire", "row": r, "col": c}, RNG)
        if BATTLESHIP.outcome(state):
            break
    assert BATTLESHIP.outcome(state).winner == 0
    assert len(BATTLESHIP.view(state, 1)["fleets"][0]) == len(FLEET)  # revealed at the end


def test_battleship_no_repeat_shot() -> None:
    state = BATTLESHIP.new_state(2, {}, RNG)
    state = play(BATTLESHIP, state, [(0, {"action": "random"}), (1, {"action": "random"})])
    state = BATTLESHIP.apply(state, 0, {"action": "fire", "row": 0, "col": 0}, RNG)
    if state["turn"] == 1:
        state = BATTLESHIP.apply(state, 1, {"action": "fire", "row": 0, "col": 0}, RNG)
    with pytest.raises(IllegalMove):
        BATTLESHIP.apply(state, 0, {"action": "fire", "row": 0, "col": 0}, RNG)


# -- chess ---------------------------------------------------------------------


def uci(state, *moves):
    """Play moves like "e2e4" or "e7e8q", alternating from the side to move."""
    for move in moves:
        state = CHESS.apply(
            state, state["turn"], {"from": move[:2], "to": move[2:4], "promotion": move[4:] or None}, RNG
        )
    return state


def board_from(rows: dict[str, str]) -> str:
    """Build a board from {"e1": "K", ...}."""
    board = ["."] * 64
    for square, piece in rows.items():
        board[(int(square[1]) - 1) * 8 + "abcdefgh".index(square[0])] = piece
    return "".join(board)


def perft(state, depth: int) -> int:
    if depth == 0:
        return 1
    total = 0
    for move in legal_moves(state):
        child = CHESS.apply(
            state,
            state["turn"],
            {"from": move.uci()[:2], "to": move.uci()[2:4], "promotion": move.promotion},
            RNG,
        )
        total += perft(child, depth - 1) if not child["result"] else (1 if depth == 1 else 0)
    return total


def test_chess_perft_start() -> None:
    state = CHESS.new_state(2, {}, RNG)
    assert len(legal_moves(state)) == 20
    assert perft(state, 3) == 8902


def test_chess_perft_kiwipete() -> None:
    # Well-known test position with castling, en passant and promotions.
    board = board_from(
        {
            "a1": "R", "e1": "K", "h1": "R", "a2": "P", "b2": "P", "c2": "P", "d2": "B", "e2": "B",
            "f2": "P", "g2": "P", "h2": "P", "c3": "N", "f3": "Q", "h3": "p", "b4": "p", "e4": "P",
            "d5": "P", "e5": "N", "a6": "b", "e6": "p", "f6": "n", "g6": "p", "a7": "p", "c7": "p",
            "d7": "p", "e7": "q", "f7": "p", "g7": "b", "a8": "r", "e8": "k", "h8": "r", "b6": "n",
        }
    )  # fmt: skip
    state = Chess.from_position(board, 0, "KQkq", None)
    assert len(legal_moves(state)) == 48
    assert perft(state, 2) == 2039


def test_chess_fools_mate_and_san() -> None:
    state = uci(CHESS.new_state(2, {}, RNG), "f2f3", "e7e5", "g2g4", "d8h4")
    assert CHESS.outcome(state).winner == 1
    assert CHESS.outcome(state).reason == "checkmate"
    assert state["history"] == ["f3", "e5", "g4", "Qh4#"]


def test_chess_castling_and_rights() -> None:
    state = uci(CHESS.new_state(2, {}, RNG), "e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6")
    assert "e1g1" in CHESS.view(state, 0)["moves"]
    state = uci(state, "e1g1")
    assert state["board"][6] == "K" and state["board"][5] == "R"
    assert "K" not in state["castling"] and "Q" not in state["castling"]
    assert state["history"][-1] == "O-O"


def test_chess_cannot_castle_through_check() -> None:
    board = board_from({"e1": "K", "h1": "R", "e8": "k", "f8": "r"})
    state = Chess.from_position(board, 0, "K", None)
    assert "e1g1" not in [m.uci() for m in legal_moves(state)]


def test_chess_en_passant() -> None:
    state = uci(CHESS.new_state(2, {}, RNG), "e2e4", "a7a6", "e4e5", "d7d5")
    assert "e5d6" in CHESS.view(state, 0)["moves"]
    state = uci(state, "e5d6")
    assert state["board"][35] == "."  # d5 pawn removed
    assert state["history"][-1] == "exd6"
    # Only right after the double step.
    state = uci(CHESS.new_state(2, {}, RNG), "e2e4", "d7d5", "e4e5", "a7a6", "a2a3")
    state = uci(state, "a6a5")
    assert "e5d6" not in CHESS.view(state, 0)["moves"]


def test_chess_promotion() -> None:
    board = board_from({"a7": "P", "e1": "K", "h8": "k"})
    state = Chess.from_position(board, 0, "", None)
    with pytest.raises(IllegalMove):
        CHESS.apply(state, 0, {"from": "a7", "to": "a8"}, RNG)
    state = uci(state, "a7a8n")
    assert state["board"][56] == "N"
    assert state["history"][-1] == "a8=N"


def test_chess_stalemate_and_material() -> None:
    state = Chess.from_position(board_from({"a8": "k", "c6": "K", "b1": "Q"}), 0, "", None)
    state = uci(state, "b1b6")
    assert CHESS.outcome(state).reason == "stalemate"
    assert CHESS.outcome(state).winner is None
    state = Chess.from_position(board_from({"h8": "k", "b7": "p", "c5": "N", "e1": "K"}), 0, "", None)
    state = uci(state, "c5b7")
    assert CHESS.outcome(state).reason == "material"


def test_chess_repetition() -> None:
    state = CHESS.new_state(2, {}, RNG)
    state = uci(state, "g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1")
    assert CHESS.outcome(state) is None
    state = uci(state, "f6g8")
    assert CHESS.outcome(state).reason == "repetition"


def test_chess_rejects_illegal() -> None:
    state = CHESS.new_state(2, {}, RNG)
    for move in ({"from": "e2", "to": "e5"}, {"from": "e7", "to": "e5"}, {"from": "z9", "to": "e4"}, {}):
        with pytest.raises(IllegalMove):
            CHESS.apply(state, 0, move, RNG)
    with pytest.raises(IllegalMove):
        CHESS.apply(state, 1, {"from": "e7", "to": "e5"}, RNG)
    # Pinned piece may not move.
    pinned = Chess.from_position(board_from({"e1": "K", "e2": "B", "e8": "r", "a8": "k"}), 0, "", None)
    assert not any(m.uci().startswith("e2") for m in legal_moves(pinned))
