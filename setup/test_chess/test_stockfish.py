import chess
import chess.engine
import chess.pgn
import time
from setup.test_chess.check_sacrifice import check_sacrifice
ENGINE_PATH = r"C:\stockfish\stockfish-windows-x86-64-universal.exe"
PGN_PATH = "test_chess/game.pgn"

LIMIT = chess.engine.Limit(time=1)




with open(PGN_PATH, encoding="utf-8-sig") as file:
    game = chess.pgn.read_game(file)

if game is None:
    raise ValueError("No valid PGN game found.")

board = game.board()

with chess.engine.SimpleEngine.popen_uci(ENGINE_PATH) as engine:
    start = time.perf_counter()

    for move in game.mainline_moves():
        mover = board.turn
        move_number = board.fullmove_number
        color = "White" if mover == chess.WHITE else "Black"

        # Analyze the position before the move
        before_analysis = engine.analyse(board, LIMIT )
        best_score = before_analysis["score"].pov(mover).score(mate_score=10000)

        # Check whether the move is a sacrifice
        is_sac = check_sacrifice(board, move,min_diff=1)

        # Convert the move to SAN before pushing it
        san = board.san(move)

        # Play the actual move
        board.push(move)

        # Analyze the position after the move
        after_analysis = engine.analyse(board, LIMIT)
        played_score = after_analysis["score"].pov(mover).score(mate_score=10000)

        # Calculate evaluation loss in pawns
        score_loss = (best_score - played_score) / 100

        # Classify the move based on evaluation loss
        classification = "Normal"

        if is_sac["is_sacrifice"] and score_loss <= 2.5:
            classification = "Brilliant !!"
        elif score_loss <= 0.5:
            classification = "Best Move"

        print(
            f"{move_number}. {color:5} {san:6} | "
            f"Type: {classification} | "
            f"Sacrifice: {is_sac} | "
            f"Score Loss: {score_loss:.2f} | "
            f"Best Score: {best_score / 100:.2f} | "
            f"Played Score: {played_score / 100:.2f}"
        )

    print(f"\nTotal time: {time.perf_counter() - start:.2f}s")