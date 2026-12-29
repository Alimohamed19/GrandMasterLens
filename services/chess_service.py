"""
chess_service: خدمة الشطرنج المركزية (المسيطر الوحيد على حالة اللعبة)
"""
import chess
import math
import os
import threading
from typing import Dict, List, Optional

MATE = 10000


class ChessService:
    def __init__(self, engine_path: str = "stockfish", depth: int = 18, threads: int = 1):
        configured_engine = os.environ.get("STOCKFISH_PATH")
        common_windows_engine = r"C:\stockfish\stockfish-windows-x86-64-universal.exe"
        if engine_path != "stockfish":
            self.engine_path = engine_path
        elif configured_engine:
            self.engine_path = configured_engine
        elif os.name == "nt" and os.path.isfile(common_windows_engine):
            self.engine_path = common_windows_engine
        else:
            self.engine_path = engine_path
        self.depth = depth
        self.threads = threads
        self._games: Dict[str, dict] = {}
        self._lock = threading.RLock()

    def create_game(self, game_id: str, fen: Optional[str] = None) -> dict:
        with self._lock:
            if game_id in self._games:
                raise ValueError(f"Game {game_id} already exists")
            board = chess.Board(fen) if fen else chess.Board()
            self._games[game_id] = {
                "board": board,
                "fen": board.fen(),
                "move_history": [],
                "pgn_moves": [],
                "last_eval": None,
            }
            return self.get_state(game_id)

    def get_state(self, game_id: str) -> dict:
        with self._lock:
            g = self._games.get(game_id)
            if not g:
                raise KeyError(f"Game {game_id} not found")
            board: chess.Board = g["board"]
            turn = "white" if board.turn else "black"
            return {
                "game_id": game_id,
                "fen": board.fen(),
                "turn": turn,
                "move_number": board.fullmove_number,
                "ply": board.ply(),
                "is_game_over": board.is_game_over(),
                "is_checkmate": board.is_checkmate(),
                "is_stalemate": board.is_stalemate(),
                "is_check": board.is_check(),
                "halfmove_clock": board.halfmove_clock,
                "fullmove_number": board.fullmove_number,
                "move_history": g["move_history"],
                "last_eval": g["last_eval"],
                "legal_moves_count": board.legal_moves.count(),
            }

    def get_legal_moves(self, game_id: str, square: Optional[str] = None) -> dict:
        with self._lock:
            board: chess.Board = self._games[game_id]["board"]
            result = []
            for move in board.legal_moves:
                from_sq = chess.square_name(move.from_square)
                to_sq = chess.square_name(move.to_square)
                if square and from_sq != square.lower():
                    continue
                result.append({
                    "uci": move.uci(),
                    "san": board.san(move),
                    "from": from_sq,
                    "to": to_sq,
                    "from_square": from_sq,
                    "to_square": to_sq,
                    "piece": board.piece_type_at(move.from_square),
                    "is_capture": board.is_capture(move),
                    "is_check": board.gives_check(move),
                    "promotion": move.promotion,
                })
            return {
                "game_id": game_id,
                "square": square,
                "turn": "white" if board.turn else "black",
                "moves": result,
                "count": len(result),
            }

    def make_move(self, game_id: str, uci: str) -> dict:
        with self._lock:
            g = self._games.get(game_id)
            if not g:
                raise KeyError(f"Game {game_id} not found")
            board: chess.Board = g["board"]
            try:
                move = chess.Move.from_uci(uci)
            except ValueError:
                return {"ok": False, "error": "Invalid UCI format"}
            if move not in board.legal_moves:
                return {"ok": False, "error": "Illegal move"}
            from_sq = chess.square_name(move.from_square)
            to_sq = chess.square_name(move.to_square)
            san_before = board.san(move)
            is_capture = board.is_capture(move)
            piece_moved = board.piece_type_at(move.from_square)
            color = "white" if board.turn else "black"
            move_number = board.fullmove_number
            eval_before = self._evaluate_board(board)
            board.push(move)
            eval_after = self._evaluate_board(board)
            classification, cp_loss = self._classify_move(
                eval_before, eval_after, color, uci
            )
            g["move_history"].append({
                "san": san_before, "uci": uci, "from": from_sq, "to": to_sq,
                "piece": piece_moved, "color": color, "is_capture": is_capture,
                "ply": board.ply(), "move_number": move_number,
                "classification": classification, "cp_loss": cp_loss,
                "eval_before": eval_before, "eval_after": eval_after,
                "fen": board.fen(),
            })
            g["pgn_moves"].append(san_before)
            g["fen"] = board.fen()
            g["last_eval"] = {
                "before": eval_before, "after": eval_after, "move": san_before,
                "classification": classification, "cp_loss": cp_loss,
            }
            analysis_error = (
                eval_before.get("error") if eval_before else None
            ) or (
                eval_after.get("error") if eval_after else None
            )
            return {
                "ok": True, "game_id": game_id, "san": san_before, "uci": uci,
                "from": from_sq, "to": to_sq, "piece": piece_moved, "color": color,
                "is_capture": is_capture, "is_check": board.is_check(),
                "is_checkmate": board.is_checkmate(), "is_stalemate": board.is_stalemate(),
                "is_game_over": board.is_game_over(), "fen": board.fen(),
                "turn": "white" if board.turn else "black",
                "move_number": board.fullmove_number, "ply": board.ply(),
                "eval_before": eval_before, "eval_after": eval_after,
                "classification": classification, "cp_loss": cp_loss,
                "analysis_available": analysis_error is None,
                "analysis_error": analysis_error,
                "move_history": [dict(entry) for entry in g["move_history"]],
                "last_eval": g["last_eval"],
                "legal_moves_count": board.legal_moves.count(),
            }

    @staticmethod
    def _classify_move(eval_before: Optional[dict], eval_after: Optional[dict],
                       color: str, uci: str):
        if not eval_before or not eval_after:
            return None, None
        cp_before = eval_before.get("cp")
        cp_after = eval_after.get("cp")
        if not isinstance(cp_before, (int, float)) or not isinstance(cp_after, (int, float)):
            return None, None

        sign = 1 if color == "white" else -1
        cp_loss = max(0, sign * (cp_before - cp_after))
        win_before = 100 / (1 + math.exp(-0.00368208 * max(-1000, min(1000, sign * cp_before))))
        win_after = 100 / (1 + math.exp(-0.00368208 * max(-1000, min(1000, sign * cp_after))))
        win_loss = max(0, win_before - win_after)

        if eval_before.get("best_uci") == uci or win_loss <= 1:
            label = "best"
        elif win_loss <= 2:
            label = "excellent"
        elif win_loss <= 5:
            label = "good"
        elif win_loss <= 10:
            label = "inaccuracy"
        elif win_loss <= 20:
            label = "mistake"
        else:
            label = "blunder"
        return label, round(cp_loss, 2)

    def undo_move(self, game_id: str) -> dict:
        with self._lock:
            g = self._games.get(game_id)
            if not g:
                raise KeyError(f"Game {game_id} not found")
            board: chess.Board = g["board"]
            if not board.move_stack:
                return {"ok": False, "error": "No moves to undo"}
            board.pop()
            if g["move_history"]:
                g["move_history"].pop()
            if g["pgn_moves"]:
                g["pgn_moves"].pop()
            g["fen"] = board.fen()
            g["last_eval"] = None
            return {
                "ok": True, "game_id": game_id, "fen": board.fen(),
                "turn": "white" if board.turn else "black",
                "move_number": board.fullmove_number, "ply": board.ply(),
                "is_game_over": board.is_game_over(),
                "move_history": [dict(entry) for entry in g["move_history"]],
                "last_eval": g["last_eval"],
                "legal_moves_count": board.legal_moves.count(),
            }

    def new_game(self, game_id: str) -> dict:
        return self.create_game(game_id)

    def remove_game(self, game_id: str):
        with self._lock:
            self._games.pop(game_id, None)

    # ---------- التحليل ----------
    def _evaluate_with_engine(self, engine, board: chess.Board) -> Optional[dict]:
        import chess.engine

        if board.is_checkmate():
            cp = -MATE if board.turn == chess.WHITE else MATE
            return {"cp": cp, "mate": 0, "best_move": None, "best_uci": None,
                    "depth": self.depth}
        if board.is_game_over():
            return {"cp": 0, "mate": None, "best_move": None, "best_uci": None,
                    "depth": self.depth}

        info = engine.analyse(board, chess.engine.Limit(depth=self.depth))
        score = info["score"].white()
        pv = info.get("pv", [])
        best = pv[0] if pv else None
        return {
            "cp": score.score(mate_score=MATE),
            "mate": score.mate(),
            "best_move": board.san(best) if best else None,
            "best_uci": best.uci() if best else None,
            "depth": self.depth,
        }

    def _evaluate_board(self, board: chess.Board) -> Optional[dict]:
        import chess.engine

        try:
            with chess.engine.SimpleEngine.popen_uci(self.engine_path) as engine:
                engine.configure({"Threads": self.threads})
                return self._evaluate_with_engine(engine, board)
        except (OSError, chess.engine.EngineError) as e:
            return {"error": str(e)}

    def analyze_position(self, game_id: str) -> dict:
        with self._lock:
            board: chess.Board = self._games[game_id]["board"]
            eval_data = self._evaluate_board(board)
            return {
                "game_id": game_id,
                "fen": board.fen(),
                "turn": "white" if board.turn else "black",
                "evaluation": eval_data,
                "analysis_available": bool(eval_data and "error" not in eval_data),
                "analysis_error": eval_data.get("error") if eval_data else "Evaluation unavailable",
                "legal_moves_count": board.legal_moves.count(),
                "is_check": board.is_check(),
                "is_checkmate": board.is_checkmate(),
                "is_stalemate": board.is_stalemate(),
            }

    def analyze_pgn(self, pgn_text: str) -> dict:
        import chess.pgn
        import io

        game = chess.pgn.read_game(io.StringIO(pgn_text))
        if game is None or game.errors:
            raise ValueError("Invalid PGN")

        board = game.board()
        positions = []
        for move in game.mainline_moves():
            if move not in board.legal_moves:
                raise ValueError("PGN contains an illegal move")
            color = "white" if board.turn else "black"
            report = {
                "san": board.san(move),
                "uci": move.uci(),
                "from": chess.square_name(move.from_square),
                "to": chess.square_name(move.to_square),
                "color": color,
                "is_capture": board.is_capture(move),
                "move_number": board.fullmove_number,
            }
            before = board.copy(stack=False)
            board.push(move)
            report.update({
                "ply": board.ply(),
                "fen": board.fen(),
                "turn_after": "white" if board.turn else "black",
                "is_check": board.is_check(),
                "is_checkmate": board.is_checkmate(),
                "is_game_over": board.is_game_over(),
            })
            positions.append((report, before, board.copy(stack=False)))

        if not positions:
            raise ValueError("PGN contains no moves")

        final_fen = board.fen()
        analysis_error = None
        reports = []
        try:
            import chess.engine
            with chess.engine.SimpleEngine.popen_uci(self.engine_path) as engine:
                engine.configure({"Threads": self.threads})
                for report, before, after in positions:
                    report["eval_before"] = self._evaluate_with_engine(engine, before)
                    report["eval_after"] = self._evaluate_with_engine(engine, after)
                    label, cp_loss = self._classify_move(
                        report["eval_before"],
                        report["eval_after"],
                        report["color"],
                        report["uci"],
                    )
                    report["classification"] = label
                    report["cp_loss"] = cp_loss
                    reports.append(report)
        except (OSError, chess.engine.EngineError) as error:
            analysis_error = str(error)

        if analysis_error:
            analyzed_plies = {report["ply"] for report in reports}
            for report, _, _ in positions:
                if report["ply"] not in analyzed_plies:
                    report.update({
                        "eval_before": None,
                        "eval_after": None,
                        "classification": None,
                        "cp_loss": None,
                    })
                    reports.append(report)

        reports.sort(key=lambda report: report["ply"])
        return {
            "total_moves": len(reports),
            "result": game.headers.get("Result", "*"),
            "white": game.headers.get("White", "?"),
            "black": game.headers.get("Black", "?"),
            "opening": game.headers.get("Opening", "?"),
            "eco": game.headers.get("ECO", "?"),
            "final_fen": final_fen,
            "analysis_available": analysis_error is None,
            "analysis_error": analysis_error,
            "reports": reports,
        }

    def list_games(self) -> List[dict]:
        with self._lock:
            return [
                {
                    "game_id": gid, "fen": g["fen"],
                    "turn": "white" if g["board"].turn else "black",
                    "move_number": g["board"].fullmove_number,
                    "ply": g["board"].ply(),
                    "is_game_over": g["board"].is_game_over(),
                    "moves_count": len(g["move_history"]),
                }
                for gid, g in self._games.items()
            ]