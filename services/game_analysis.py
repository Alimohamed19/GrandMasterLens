"""
analyses: العمود الفقري لتحليل الجيم.

الملفات المطلوبة جنب الملف ده:
  opening.py (analyze_pgn, load_book)   explorer.py (analyze_opening_explorer)
  chess_phases.py   sacrifice.py (check_sacrifice)   game_accuracy.py (game_accurcy)

الاستخدام:
    with analyses(pgn_text, "stockfish") as a:
        a.analyze(progress=lambda done, total: print(done, "/", total))
        print(a.summary())
        node = a.node_at(10)              # بعد النقلة العاشرة (ply)
        report, new = a.play("Nf3", node) # تفريعة جديدة
"""
import io
import threading

import chess
import chess.engine
import chess.pgn

from  services import chess_phases
from services.game_accuracy import game_accurcy
from services.opening import analyze_pgn, load_book
from services.sacrifice import PIECE_VALUES, _see, check_sacrifice

MATE = 10000


def _balance(board, color):
    return sum(PIECE_VALUES[p.piece_type] * (1 if p.color == color else -1)
               for p in board.piece_map().values())


def _category(win):
    """3 مكسب، 2 تعادل، 1 خسارة ضئيلة، 0 انهيار."""
    return 3 if win >= 70 else 2 if win >= 30 else 1 if win >= 10 else 0


def find_tactic(board, info):
    """هل صاحب الدور عنده تكتيك؟ (مات أو كسب مادة) وهل محتاج تضحية؟"""
    pv = info["pv"]
    if not pv:
        return None
    color = board.turn
    mate = info["mate"]
    has_mate = mate is not None and (mate > 0) == (color == chess.WHITE)

    line, b = [], board.copy(stack=False)
    start = lowest = _balance(b, color)
    for i, mv in enumerate(pv[:12]):
        if i >= 8 and not b.is_capture(mv):
            break
        line.append(b.san(mv))
        b.push(mv)
        lowest = min(lowest, _balance(b, color))
    gain = _balance(b, color) - start
    # لو الخط وقف في نص تبادل، نخصم الرد المتاح للخصم
    if line and b.turn != color:
        gain -= _see(b, b.peek().to_square)[0]

    if not has_mate and gain < 2:
        return None
    return {
        "type": "mate" if has_mate else "material",
        "mate_in": abs(mate) if has_mate else None,
        "gain": gain,
        "needs_sacrifice": (check_sacrifice(board, pv[0])["is_sacrifice"]
                            or lowest - start <= -2),
        "line": line,
    }


def _hanging(board):
    """قطع الطرف اللي لسه لاعب، اللي الخصم (صاحب الدور) يقدر يكسبها."""
    out = {}
    for sq, p in board.piece_map().items():
        if p.color != board.turn and p.piece_type not in (chess.PAWN, chess.KING):
            gain = _see(board, sq)[0]
            if gain >= 2:
                out[sq] = (p, gain)
    return out


class analyses:
    def __init__(self, pgn_text, engine_path="stockfish", depth=18,
                 quick_depth=12, threads=1):
        self.pgn_text = pgn_text
        self.game = chess.pgn.read_game(io.StringIO(pgn_text))
        if self.game is None or self.game.errors or not self.game.variations:
            raise ValueError("PGN فاضي أو غير صالح")
        self.engine_path, self.threads = engine_path, threads
        self.depth, self.quick_depth = depth, quick_depth
        self.accuracy_data = game_accurcy()
        self.opening_info = None
        self.reports = {}              # node -> تقرير النقلة
        self._positions = {}           # node -> تحليل الوضعية
        self._engines = {}             # "main" / "branch"
        self._locks = {"main": threading.Lock(), "branch": threading.Lock()}
        self._tree_lock = threading.RLock()
        try:
            self._book = load_book()[1]
            self.opening_info = analyze_pgn(pgn_text)
        except Exception as e:         # مفيش نت: نكمل من غير book
            self._book = set()
            self.opening_error = str(e)

    # ---------- المحرك ----------
    def _engine(self, kind):
        if kind not in self._engines:
            engine = chess.engine.SimpleEngine.popen_uci(self.engine_path)
            engine.configure({"Threads": self.threads})
            self._engines[kind] = engine
        return self._engines[kind]

    def close(self):
        for engine in self._engines.values():
            engine.quit()
        self._engines.clear()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

    def _position(self, node, kind):
        depth = self.depth if kind == "main" else self.quick_depth
        cached = self._positions.get(node)
        if cached and cached["depth"] >= depth:
            return cached
        board = node.board()
        data = {"depth": depth, "mate": None, "pv": [], "best": None,
                "second_cp": None}
        if board.is_game_over():
            data["cp"] = (0 if not board.is_checkmate()
                          else -MATE if board.turn == chess.WHITE else MATE)
        else:
            with self._locks[kind]:
                infos = self._engine(kind).analyse(
                    board, chess.engine.Limit(depth=depth), multipv=2)
            score = infos[0]["score"].white()
            pv = infos[0].get("pv", [])
            data.update(cp=score.score(mate_score=MATE), mate=score.mate(),
                        pv=pv, best=pv[0] if pv else None)
            if len(infos) > 1:
                data["second_cp"] = infos[1]["score"].white().score(mate_score=MATE)
        data["tactic"] = find_tactic(board, data)
        self._positions[node] = data
        return data

    # ---------- التصنيف ----------
    def _classify(self, node, kind):
        parent, move = node.parent, node.move
        before, after = self._position(parent, kind), self._position(node, kind)
        board, new_board = parent.board(), node.board()
        color = board.turn
        sign = 1 if color == chess.WHITE else -1

        def win(cp):
            return game_accurcy.cp_to_win(sign * cp)

        win_before, win_after = win(before["cp"]), win(after["cp"])
        loss = max(0.0, win_before - win_after)
        cp_loss = max(0, sign * (before["cp"] - after["cp"]))
        is_best = move == before["best"] or new_board.is_checkmate()

        parent_report = self.reports.get(parent)
        in_book = ((parent.parent is None or
                    bool(parent_report and parent_report["book"]))
                   and new_board.epd() in self._book)

        # التضحية: على مربع الوصول، أو ساب قطعة تانية تتاكل
        sacrifice = check_sacrifice(board, move)["is_sacrifice"]
        if not sacrifice and not new_board.is_game_over():
            old = (_hanging(parent.parent.board())
                   if parent.parent is not None else {})
            taken = board.piece_at(move.to_square)
            gained = PIECE_VALUES[taken.piece_type] if taken else 0
            sacrifice = any(
                sq != move.to_square and value - gained >= 2
                and old.get(sq, (None,))[0] != piece
                for sq, (piece, value) in _hanging(new_board).items())

        # تكتيك كان متاح وفات
        chance, threat = before["tactic"], after["tactic"]
        missed = False
        if chance and not is_best:
            if chance["type"] == "mate":
                still_mate = after["mate"] is not None and sign * after["mate"] > 0
                missed = not still_mate and not new_board.is_checkmate()
            else:
                missed = loss >= 10 or cp_loss >= 200
        # الخصم غلط في نقلته وأنا ضيعت المكسب
        opp_erred = bool(parent_report and parent_report["win_loss"] >= 10)
        if opp_erred and _category(win_before) == 3 > _category(win_after) and loss >= 10:
            missed = True

        base = ("best" if is_best or loss <= 1 else
                "excellent" if loss <= 2 else
                "good" if loss <= 5 else
                "inaccuracy" if loss <= 10 else
                "mistake" if loss <= 20 else "blunder")

        # great: النقلة الوحيدة اللي بتحافظ على النتيجة
        recapture = (board.move_stack and board.is_capture(move)
                     and move.to_square == board.peek().to_square
                     and parent.parent.board().is_capture(parent.move))
        great = False
        if (is_best and before["second_cp"] is not None and not recapture
                and board.legal_moves.count() > 1):
            second = win(before["second_cp"])
            great = (_category(win_before) > _category(second)
                     and win_before - second >= 10)

        drops = _category(win_after) < _category(win_before)
        allows = bool(threat) and (loss > 20 or (loss >= 10 and drops))

        if in_book:
            label = "book"
        elif sacrifice and (great or base in ("best", "excellent", "good")):
            label = "brilliant"
        elif great:
            label = "great"
        elif allows:
            label = "blunder"
        elif missed:
            label = "miss"
        else:
            label = base

        best = before["best"]
        return {
            "ply": new_board.ply(),
            "move_number": board.fullmove_number,
            "color": "white" if color else "black",
            "san": board.san(move),
            "label": label,
            "book": in_book,
            "sacrifice": sacrifice,
            "cp_before": before["cp"], "cp_after": after["cp"],
            "win_loss": round(loss, 2),
            "best_move": board.san(best) if best else None,
            "tactic_before": chance,        # تكتيك كان معايا
            "tactic_after": threat,         # تكتيك بقى مع الخصم
            "missed_tactic": missed,
            "fen": new_board.fen(),
        }

    # ---------- الدالة الرئيسية ----------
    def analyze(self, progress=None, should_stop=None):
        """Analyze the mainline."""

        nodes = list(self.game.mainline())
        ranges = chess_phases.analyze(self.game)[3]
        names = game_accurcy.PHASES

        self.accuracy_data.reset()

        for i, node in enumerate(nodes, 1):

            if should_stop and should_stop():
                return None

            report = self._classify(node, "main")

            report["phase"] = next(
                (names[k] for k, (s, e) in enumerate(ranges) if s <= i < e),
                names[-1]
            )

            self.reports[node] = report

            self.accuracy_data.add_move(
                report["color"],
                report["cp_before"],
                report["cp_after"],
                report["label"],
                san=report["san"],
                phase=report["phase"],
                move_number=report["move_number"]
            )

            if progress:
                progress(i, len(nodes))

        return self.mainline()

    # ---------- التفريعات ----------
    def play(self, move, node=None):
        """
        العب نقلة (chess.Move أو UCI أو SAN) من أي node.
        لو التفريعة موجودة بترجعها، ولو لأ بتتعمل وتتحلل بسرعة.
        ترجع (التقرير, الـ node الجديدة) عشان تكمل منها.
        """
        node = node or self.game
        board = node.board()
        if isinstance(move, str):
            try:
                move = board.parse_uci(move)
            except ValueError:
                move = board.parse_san(move)
        if move not in board.legal_moves:
            raise ValueError("النقلة غير قانونية")
        with self._tree_lock:
            child = (node.variation(move) if node.has_variation(move)
                     else node.add_variation(move))
        if child not in self.reports:
            report = self._classify(child, "branch")
            features = chess_phases.extract(child.board())
            probs = chess_phases.probabilities(features, child.board().ply())
            phase = probs.index(max(probs))
            old = self.reports.get(node)
            if old:      # المرحلة مترجعش لورا
                phase = max(phase, game_accurcy.PHASES.index(old["phase"]))
            report["phase"] = game_accurcy.PHASES[phase]
            self.reports[child] = report
        return self.reports[child], child

    # ---------- الاستعلام بعد التحليل ----------
    def node_at(self, ply):
        """ply=0 البداية، 1 بعد أول نقلة للأبيض، وهكذا."""
        return self.game if ply == 0 else list(self.game.mainline())[ply - 1]

    def mainline(self):
        return [self.reports[n] for n in self.game.mainline() if n in self.reports]

    def suggestions(self, node=None):
        """أحسن نقلة والخط المقترح من وضعية معينة."""
        node = node or self.game
        data = self._positions.get(node) or self._position(node, "branch")
        board = node.board()
        return {
            "best_move": board.san(data["best"]) if data["best"] else None,
            "line": board.variation_san(data["pv"][:8]) if data["pv"] else "",
            "cp": data["cp"], "mate": data["mate"], "tactic": data["tactic"],
        }

    def accuracy(self, color=None, phase=None):
        return self.accuracy_data.accuracy(color, phase)

    def summary(self):
        return {"opening": self.opening_info, **self.accuracy_data.summary()}

    def explorer(self, node=None, **options):
        """إحصائيات أساتذة Lichess للوضعية (محتاجة نت و token)."""
        from move_exploral import analyze_opening_explorer
        node = node or self.game
        exporter = chess.pgn.StringExporter(variations=False, comments=False)
        line = chess.pgn.Game.from_board(node.board())
        try:
            return analyze_opening_explorer(
                line.accept(exporter),
                after_plies=len(node.board().move_stack), **options)
        except Exception as e:
            return {"error": str(e)}

    def to_pgn(self):
        """الجيم بكل التفريعات."""
        return str(self.game)