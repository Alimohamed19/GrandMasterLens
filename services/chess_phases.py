"""
تقسيم جيم الشطرنج إلى Opening / Middlegame / Endgame
pip install chess
python chess_phases.py game.pgn [--book book.bin] [--verbose]

الفكرة: كل وضعية بتاخد احتمال لكل مرحلة، وبعدين نختار أحسن نقطتين
تقسيم على مستوى الجيم كله (فالمرحلة مش بترجع لورا بسبب نقلة شاذة).
"""
import argparse
import io
import math
from dataclasses import dataclass
from typing import NamedTuple

import chess
import chess.pgn
import chess.polyglot

VALUES = {chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9}
MINOR_HOMES = {
    chess.WHITE: [(chess.B1, chess.KNIGHT), (chess.G1, chess.KNIGHT),
                  (chess.C1, chess.BISHOP), (chess.F1, chess.BISHOP)],
    chess.BLACK: [(chess.B8, chess.KNIGHT), (chess.G8, chess.KNIGHT),
                  (chess.C8, chess.BISHOP), (chess.F8, chess.BISHOP)],
}
NAMES = ("Opening", "Middlegame", "Endgame")


def sigmoid(x):
    return 1 / (1 + math.exp(-x))


@dataclass
class Features:
    npm: int            # قيمة القطع (من غير العساكر) للطرفين
    pieces: int         # عدد القطع الكبيرة والصغيرة
    development: float  # نسبة خروج الأحصنة والأفيال من بيوتها
    king_done: float    # الملوك حسمت أمرها (بيّتت أو فقدت حق التبييت)
    backrank: float     # مدى فضاء الصف الأول
    contact: float      # مدى الاشتباك بين الطرفين


def extract(board):
    pieces = [p for p in board.piece_map().values() if p.piece_type in VALUES]
    home = king_done = backrank = attacked = 0
    for color in chess.COLORS:
        home += sum(board.piece_at(sq) == chess.Piece(pt, color)
                    for sq, pt in MINOR_HOMES[color])
        king_done += not board.has_castling_rights(color)

        rank = chess.BB_RANK_1 if color else chess.BB_RANK_8
        back = board.occupied_co[color] & rank & ~board.pawns & ~board.kings
        backrank += max(0, 7 - chess.popcount(back)) / 7

        attacked += sum(board.is_attacked_by(not color, sq)
                        for sq in chess.SquareSet(board.occupied_co[color]))
    return Features(
        npm=sum(VALUES[p.piece_type] for p in pieces),
        pieces=len(pieces),
        development=1 - home / 8,
        king_done=king_done / 2,
        backrank=backrank / 2,
        contact=min(1, attacked / 8),
    )


def probabilities(f, ply):
    """احتمال (افتتاحية، وسط، نهاية) للوضعية."""
    end = 0.6 * sigmoid((21 - f.npm) / 3) + 0.4 * sigmoid((6.5 - f.pieces) / 0.8)
    progress = (0.35 * f.development + 0.15 * f.king_done + 0.20 * f.backrank
                + 0.10 * f.contact + 0.20 * sigmoid((ply - 20) / 5))
    opening = 1 - sigmoid((progress - 0.55) / 0.08)
    return ((1 - end) * opening, (1 - end) * (1 - opening), end)


def best_split(probs):
    """يختار a, b بحيث: [0,a) افتتاحية، [a,b) وسط، [b,n) نهاية."""
    n = len(probs)
    prefix = [[0.0], [0.0], [0.0]]
    for p in probs:
        for k in range(3):
            prefix[k].append(prefix[k][-1] + math.log(max(p[k], 1e-6)))

    best, best_a, result = -math.inf, 0, (0, 0)
    for b in range(n + 1):
        # أفضل a لحد b
        score_a = prefix[0][b] - prefix[1][b]
        if score_a > best:
            best, best_a = score_a, b
        total = best + prefix[1][b] + prefix[2][n] - prefix[2][b]
        if b == 0 or total > result_score:
            result_score, result = total, (best_a, b)
    return result


def book_depth(game, path):
    """عدد النقلات من البداية اللي موجودة في كتاب الافتتاحيات."""
    board, depth = game.board(), 0
    with chess.polyglot.open_reader(path) as reader:
        for move in game.mainline_moves():
            if all(e.move != move for e in reader.find_all(board)):
                break
            board.push(move)
            depth += 1
    return depth


def analyze(game, book=None):
    board = game.board()
    boards = [board.copy()]
    for move in game.mainline_moves():
        board.push(move)
        boards.append(board.copy())

    # ply محسوب من رقم النقلة، عشان الجيمات اللي بتبدأ من FEN
    features = [extract(b) for b in boards]
    probs = [probabilities(f, b.ply()) for f, b in zip(features, boards)]

    if book:  # طول ما النقلات من الكتاب يبقى لسه في الافتتاحية
        for i in range(book_depth(game, book) + 1):
            probs[i] = (0.98, 0.01, 0.01)

    a, b = best_split(probs)
    ranges = [(0, a), (a, b), (b, len(boards))]
    return boards, features, probs, ranges


def move_label(boards, i):
    """اسم النقلة اللي أدت للوضعية رقم i."""
    if i == 0:
        return "البداية"
    before, move = boards[i - 1], boards[i].peek()
    dots = "." if before.turn else "..."
    return f"{before.fullmove_number}{dots} {before.san(move)}"


class Phases(NamedTuple):
    opening_end: int  # آخر نص نقلة (ply) في الافتتاحية
    middle_end: int   # آخر نص نقلة في وسط الجيم


def get_phases(game):
    """
    تاخد chess.pgn.Game أو نص PGN وترجع (opening_end, middle_end).

    الافتتاحية : ply من 1 إلى opening_end
    وسط الجيم  : من opening_end+1 إلى middle_end
    النهاية    : من middle_end+1 إلى آخر الجيم
    لو المرحلة ماحصلتش، مداها بيطلع فاضي.
    """
    if isinstance(game, str):
        game = chess.pgn.read_game(io.StringIO(game))
    if game is None:
        raise ValueError("PGN فاضي")
    a, b = analyze(game)[3][1]  # حدود وسط الجيم
    return Phases(max(a - 1, 0), max(b - 1, 0))


def report(game, book=None, verbose=False):
    boards, features, probs, ranges = analyze(game, book)
    h = game.headers
    print(f"\n{h.get('White', '?')} vs {h.get('Black', '?')}  {h.get('Result', '')}")
    for name, (start, stop) in zip(NAMES, ranges):
        if start == stop:
            print(f"{name:11}: الجيم ماوصلش للمرحلة دي")
            continue
        confidence = sum(p[NAMES.index(name)] for p in probs[start:stop]) / (stop - start)
        print(f"{name:11}: من {move_label(boards, start)}  إلى "
              f"{move_label(boards, stop - 1)}  (ثقة {confidence:.0%})")
        print(f"{'':13}FEN: {boards[start].fen()}")

    if verbose:
        for i, (f, p) in enumerate(zip(features, probs)):
            print(f"{move_label(boards, i):14} npm={f.npm:2} "
                  f"O={p[0]:.2f} M={p[1]:.2f} E={p[2]:.2f}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pgn", help="ملف PGN (ممكن فيه أكتر من جيم)")
    ap.add_argument("--book", help="كتاب افتتاحيات polyglot (.bin) اختياري")
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()

    with open(args.pgn, encoding="utf-8-sig", errors="replace") as fh:
        while (game := chess.pgn.read_game(fh)) is not None:
            report(game, args.book, args.verbose)


if __name__ == "__main__":
    main()
