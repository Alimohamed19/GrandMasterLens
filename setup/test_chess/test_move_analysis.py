import os
import tempfile
import unittest

from services.chess_service import ChessService


class MoveAnalysisTests(unittest.TestCase):
    def setUp(self):
        missing_engine = os.path.join(
            tempfile.gettempdir(), "grandmasterlens-missing-stockfish.exe"
        )
        self.service = ChessService(engine_path=missing_engine)

    def test_classification_uses_the_moving_side_perspective(self):
        before = {"cp": 100, "best_uci": "d2d4"}
        after = {"cp": -300, "best_uci": "d2d4"}

        label, loss = self.service._classify_move(before, after, "white", "e2e4")
        self.assertEqual(label, "blunder")
        self.assertEqual(loss, 400)

        label, loss = self.service._classify_move(
            {"cp": 100, "best_uci": "e2e4"},
            {"cp": 100, "best_uci": None},
            "white",
            "e2e4",
        )
        self.assertEqual(label, "best")
        self.assertEqual(loss, 0)

        label, loss = self.service._classify_move(
            {"cp": 100, "best_uci": "d7d5"},
            {"cp": 300, "best_uci": "d7d5"},
            "black",
            "e7e5",
        )
        self.assertIn(label, {"inaccuracy", "mistake", "blunder"})
        self.assertEqual(loss, 200)

    def test_live_move_reports_analysis_unavailable_without_stockfish(self):
        self.service.create_game("live-analysis")

        result = self.service.make_move("live-analysis", "e2e4")

        self.assertTrue(result["ok"])
        self.assertFalse(result["analysis_available"])
        self.assertIsNotNone(result["analysis_error"])
        self.assertIsNone(result["classification"])
        self.assertEqual(result["move_history"][0]["san"], "e4")
        self.assertEqual(result["move_history"][0]["fen"], result["fen"])

    def test_pgn_keeps_move_sequence_when_engine_is_unavailable(self):
        result = self.service.analyze_pgn("1. e4 e5 2. Nf3 Nc6")

        self.assertFalse(result["analysis_available"])
        self.assertEqual(result["total_moves"], 4)
        self.assertEqual(
            [move["san"] for move in result["reports"]],
            ["e4", "e5", "Nf3", "Nc6"],
        )
        self.assertTrue(result["final_fen"].startswith("r1bqkbnr"))
        self.assertTrue(all(move["classification"] is None for move in result["reports"]))


if __name__ == "__main__":
    unittest.main()
