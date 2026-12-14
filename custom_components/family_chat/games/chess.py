"""Chess with the complete rules.

Castling, en passant, promotion, check, checkmate and stalemate are
supported. Draws by threefold repetition, the fifty-move rule and
insufficient material are applied automatically; players may also agree to
a draw. Seat 0 plays white.

The board is a 64 character string, index = rank * 8 + file (a1 = 0,
h8 = 63), upper case for white, lower case for black and "." for empty.
"""

from __future__ import annotations

import random
from typing import Any, NamedTuple

from .base import GameInfo, GameRules, IllegalMove, Move, State, finish

START = "RNBQKBNR" + "P" * 8 + "." * 32 + "p" * 8 + "rnbqkbnr"
FILES = "abcdefgh"
KNIGHT = ((1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2))
KING = tuple((df, dr) for df in (-1, 0, 1) for dr in (-1, 0, 1) if df or dr)
ROOK_DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))
BISHOP_DIRS = ((1, 1), (1, -1), (-1, 1), (-1, -1))
PROMOTIONS = "qrbn"


class ChessMove(NamedTuple):
    """A move in board indexes."""

    src: int
    dst: int
    promotion: str = ""  # lower case piece letter

    def uci(self) -> str:
        """Return the move as e.g. "e7e8q"."""
        return square_name(self.src) + square_name(self.dst) + self.promotion


def square_name(index: int) -> str:
    """Return "e4" for an index."""
    return FILES[index % 8] + str(index // 8 + 1)


def parse_square(name: Any) -> int:
    """Return the index of a square name, or raise IllegalMove."""
    if not isinstance(name, str) or len(name) != 2 or name[0] not in FILES or name[1] not in "12345678":
        raise IllegalMove("invalid square")
    return (int(name[1]) - 1) * 8 + FILES.index(name[0])


def color_of(piece: str) -> int | None:
    """Return 0 for white, 1 for black, None for empty."""
    if piece == ".":
        return None
    return 0 if piece.isupper() else 1


def _on_board(file: int, rank: int) -> bool:
    return 0 <= file < 8 and 0 <= rank < 8


def attacked(board: str, square: int, by: int) -> bool:
    """Return True if a piece of colour ``by`` attacks ``square``."""
    file, rank = square % 8, square // 8

    def piece_at(f: int, r: int) -> str:
        return board[r * 8 + f]

    def is_(piece: str, kind: str) -> bool:
        return piece != "." and piece.lower() == kind and color_of(piece) == by

    pawn_rank = rank - 1 if by == 0 else rank + 1
    for df in (-1, 1):
        if _on_board(file + df, pawn_rank) and is_(piece_at(file + df, pawn_rank), "p"):
            return True
    for df, dr in KNIGHT:
        if _on_board(file + df, rank + dr) and is_(piece_at(file + df, rank + dr), "n"):
            return True
    for df, dr in KING:
        if _on_board(file + df, rank + dr) and is_(piece_at(file + df, rank + dr), "k"):
            return True
    for dirs, kinds in ((ROOK_DIRS, "rq"), (BISHOP_DIRS, "bq")):
        for df, dr in dirs:
            f, r = file + df, rank + dr
            while _on_board(f, r):
                piece = piece_at(f, r)
                if piece != ".":
                    if color_of(piece) == by and piece.lower() in kinds:
                        return True
                    break
                f, r = f + df, r + dr
    return False


def king_square(board: str, color: int) -> int:
    """Return the square of a king."""
    return board.index("K" if color == 0 else "k")


def in_check(board: str, color: int) -> bool:
    """Return True if the king of ``color`` is attacked."""
    return attacked(board, king_square(board, color), 1 - color)


def _pseudo_moves(state: State, color: int) -> list[ChessMove]:
    board: str = state["board"]
    ep: int | None = state["ep"]
    moves: list[ChessMove] = []
    forward = 1 if color == 0 else -1
    last_rank = 7 if color == 0 else 0
    start_rank = 1 if color == 0 else 6
    for src, piece in enumerate(board):
        if color_of(piece) != color:
            continue
        file, rank = src % 8, src // 8
        kind = piece.lower()
        if kind == "p":
            targets: list[int] = []
            one = src + 8 * forward
            if board[one] == ".":
                targets.append(one)
                two = src + 16 * forward
                if rank == start_rank and board[two] == ".":
                    targets.append(two)
            for df in (-1, 1):
                if not _on_board(file + df, rank + forward):
                    continue
                dst = (rank + forward) * 8 + file + df
                if color_of(board[dst]) == 1 - color or dst == ep:
                    targets.append(dst)
            for dst in targets:
                if dst // 8 == last_rank:
                    moves.extend(ChessMove(src, dst, p) for p in PROMOTIONS)
                else:
                    moves.append(ChessMove(src, dst))
        elif kind in "nk":
            for df, dr in KNIGHT if kind == "n" else KING:
                if _on_board(file + df, rank + dr):
                    dst = (rank + dr) * 8 + file + df
                    if color_of(board[dst]) != color:
                        moves.append(ChessMove(src, dst))
        else:
            dirs = {"r": ROOK_DIRS, "b": BISHOP_DIRS, "q": ROOK_DIRS + BISHOP_DIRS}[kind]
            for df, dr in dirs:
                f, r = file + df, rank + dr
                while _on_board(f, r):
                    dst = r * 8 + f
                    target = color_of(board[dst])
                    if target != color:
                        moves.append(ChessMove(src, dst))
                    if target is not None:
                        break
                    f, r = f + df, r + dr
    # Castling: king and rook unmoved, squares between empty, king not in,
    # through or into check.
    rights: str = state["castling"]
    home = 4 if color == 0 else 60
    if board[home] == ("K" if color == 0 else "k") and not attacked(board, home, 1 - color):
        for flag, rook, between, path in (("K", 7, (5, 6), (5, 6)), ("Q", 0, (1, 2, 3), (3, 2))):
            if color == 1:
                flag = flag.lower()
                rook += 56
                between = tuple(s + 56 for s in between)
                path = tuple(s + 56 for s in path)
            if (
                flag in rights
                and board[rook] == ("R" if color == 0 else "r")
                and all(board[s] == "." for s in between)
                and not any(attacked(board, s, 1 - color) for s in path)
            ):
                moves.append(ChessMove(home, path[1]))
    return moves


def _make(state: State, move: ChessMove) -> dict[str, Any]:
    """Return board, castling and en passant after a (pseudo-legal) move."""
    board = list(state["board"])
    piece = board[move.src]
    color = color_of(piece)
    captured = board[move.dst]
    board[move.dst] = piece
    board[move.src] = "."
    ep = None
    if piece.lower() == "p":
        if move.dst == state["ep"]:
            captured = board[move.dst - 8 if color == 0 else move.dst + 8]
            board[move.dst - 8 if color == 0 else move.dst + 8] = "."
        if abs(move.dst - move.src) == 16:
            ep = (move.src + move.dst) // 2
        if move.promotion:
            board[move.dst] = move.promotion.upper() if color == 0 else move.promotion
    if piece.lower() == "k" and abs(move.dst - move.src) == 2:
        rook_src, rook_dst = (
            (move.src + 3, move.src + 1) if move.dst > move.src else (move.src - 4, move.src - 1)
        )
        board[rook_dst] = board[rook_src]
        board[rook_src] = "."
    rights = state["castling"]
    for square, lost in ((4, "KQ"), (60, "kq"), (0, "Q"), (7, "K"), (56, "q"), (63, "k")):
        if square in (move.src, move.dst):
            rights = "".join(r for r in rights if r not in lost)
    return {"board": "".join(board), "castling": rights, "ep": ep, "captured": captured}


def legal_moves(state: State) -> list[ChessMove]:
    """Return every legal move of the side to move."""
    color = state["turn"]
    return [m for m in _pseudo_moves(state, color) if not in_check(_make(state, m)["board"], color)]


def position_key(board: str, turn: int, castling: str, ep: int | None) -> str:
    """Return the identity of a position for the repetition rule."""
    return f"{board}{turn}{castling}{ep if ep is not None else '-'}"


def insufficient_material(board: str) -> bool:
    """Return True if neither side can possibly checkmate."""
    others = [(i, p.lower()) for i, p in enumerate(board) if p not in ".Kk"]
    if not others:
        return True
    if len(others) == 1 and others[0][1] in "bn":
        return True
    if all(kind == "b" for _, kind in others):
        return len({(i % 8 + i // 8) % 2 for i, _ in others}) == 1
    return False


def san(state: State, move: ChessMove, legal: list[ChessMove]) -> str:
    """Return the standard algebraic notation of a legal move (without check marks)."""
    board = state["board"]
    piece = board[move.src]
    kind = piece.lower()
    if kind == "k" and abs(move.dst - move.src) == 2:
        return "O-O" if move.dst > move.src else "O-O-O"
    capture = board[move.dst] != "." or (kind == "p" and move.dst == state["ep"])
    if kind == "p":
        text = (FILES[move.src % 8] + "x" if capture else "") + square_name(move.dst)
        return text + ("=" + move.promotion.upper() if move.promotion else "")
    rivals = [m for m in legal if m.dst == move.dst and m.src != move.src and board[m.src] == piece]
    hint = ""
    if rivals:
        if all(m.src % 8 != move.src % 8 for m in rivals):
            hint = FILES[move.src % 8]
        elif all(m.src // 8 != move.src // 8 for m in rivals):
            hint = str(move.src // 8 + 1)
        else:
            hint = square_name(move.src)
    return kind.upper() + hint + ("x" if capture else "") + square_name(move.dst)


class Chess(GameRules):
    """Standard chess."""

    info = GameInfo(id="chess", draw_offers=True)

    def new_state(self, players: int, options: dict[str, Any], rng: random.Random) -> State:
        return self.from_position(START, 0, "KQkq", None)

    @staticmethod
    def from_position(board: str, turn: int, castling: str, ep: int | None, halfmove: int = 0) -> State:
        """Return a state for a position (also used by tests)."""
        return {
            "board": board,
            "turn": turn,
            "castling": castling,
            "ep": ep,
            "halfmove": halfmove,
            "history": [],
            "last": None,
            "positions": {position_key(board, turn, castling, ep): 1},
            "result": None,
        }

    def to_move(self, state: State) -> list[int]:
        return [] if state["result"] else [state["turn"]]

    def _apply(self, state: State, seat: int, move: Move, rng: random.Random) -> None:
        src = parse_square(move.get("from"))
        dst = parse_square(move.get("to"))
        promotion = move.get("promotion") or ""
        legal = legal_moves(state)
        wanted = ChessMove(src, dst, promotion)
        if wanted not in legal:
            if any(m.src == src and m.dst == dst for m in legal):
                raise IllegalMove("choose a promotion piece")
            raise IllegalMove("illegal move")
        notation = san(state, wanted, legal)
        pawn_or_capture = state["board"][src].lower() == "p" or state["board"][dst] != "."
        after = _make(state, wanted)
        state["board"] = after["board"]
        state["castling"] = after["castling"]
        state["ep"] = after["ep"]
        state["turn"] = 1 - seat
        state["halfmove"] = 0 if pawn_or_capture else state["halfmove"] + 1
        state["last"] = [square_name(src), square_name(dst)]
        key = position_key(state["board"], state["turn"], state["castling"], state["ep"])
        state["positions"][key] = state["positions"].get(key, 0) + 1

        replies = legal_moves(state)
        check = in_check(state["board"], state["turn"])
        if not replies:
            finish(state, seat if check else None, "checkmate" if check else "stalemate")
        elif state["positions"][key] >= 3:
            finish(state, None, "repetition")
        elif state["halfmove"] >= 100:
            finish(state, None, "fifty_moves")
        elif insufficient_material(state["board"]):
            finish(state, None, "material")
        state["history"].append(notation + ("#" if check and not replies else "+" if check else ""))

    def view(self, state: State, seat: int | None) -> dict[str, Any]:
        result = {key: value for key, value in state.items() if key != "positions"}
        result["check"] = (
            square_name(king_square(state["board"], state["turn"]))
            if not state["result"] and in_check(state["board"], state["turn"])
            else None
        )
        mine = seat is not None and seat in self.to_move(state)
        result["moves"] = [m.uci() for m in legal_moves(state)] if mine else []
        return result


RULES = Chess()
