import chess
import chess.pgn
import hashlib
import io


def generate_game_id(pgn: str) -> str:
    game = chess.pgn.read_game(io.StringIO(pgn))

    if game is None:
        raise ValueError("Invalid PGN")

    board = game.board()

    fingerprint = []

    fingerprint.append(board.fen())

    for move in game.mainline_moves():
        if move not in board.legal_moves:
            raise ValueError("Illegal move")

        fingerprint.append(move.uci())
        board.push(move)

    content = "|".join(fingerprint)

    return hashlib.sha256(content.encode()).hexdigest()