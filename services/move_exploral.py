
import io
import chess
import chess.pgn
import requests


def analyze_opening_explorer(
    pgn_text,
    after_plies=6,
    moves=12,
    top_games=5
):
    """
    Explore an opening position using Lichess Masters database.

    after_plies:
        Number of half-moves to reach the position.
        6 = after 3... Nf6

    moves:
        Number of candidate moves to retrieve.

    top_games:
        Number of example games to retrieve.
    """

    game = chess.pgn.read_game(io.StringIO(pgn_text))

    if game is None:
        raise ValueError("Invalid PGN")

    board = game.board()
    played_moves = []

    for move in game.mainline_moves():
        if len(played_moves) >= after_plies:
            break

        san = board.san(move)
        played_moves.append(san)
        board.push(move)

    if len(played_moves) != after_plies:
        raise ValueError("PGN does not contain enough moves")

    params = {
        "fen": board.fen(),
        "moves": moves,
        "topGames": top_games
    }

    response = requests.get(
        "https://explorer.lichess.ovh/masters",
        params=params,
        timeout=30
    )

    response.raise_for_status()
    data = response.json()

    white = data.get("white", 0)
    draws = data.get("draws", 0)
    black = data.get("black", 0)

    total = white + draws + black

    def percentage(value):
        return round(value / total * 100, 2) if total else 0

    candidates = []

    for item in data.get("moves", []):

        w = item.get("white", 0)
        d = item.get("draws", 0)
        b = item.get("black", 0)

        games = w + d + b

        candidates.append({
            "san": item.get("san"),
            "uci": item.get("uci"),
            "games": games,

            "white_wins": w,
            "draws": d,
            "black_wins": b,

            "white_percentage": round(w / games * 100, 2) if games else 0,
            "draw_percentage": round(d / games * 100, 2) if games else 0,
            "black_percentage": round(b / games * 100, 2) if games else 0,

            "average_rating": item.get("averageRating"),
            "opening": item.get("opening")
        })

    return {
        "position": {
            "fen": board.fen(),
            "after_plies": after_plies,
            "side_to_move": "White" if board.turn else "Black",
            "played_moves": played_moves
        },

        "statistics": {
            "total_games": total,
            "white_wins": white,
            "draws": draws,
            "black_wins": black,
            "white_percentage": percentage(white),
            "draw_percentage": percentage(draws),
            "black_percentage": percentage(black)
        },

        "opening": data.get("opening"),

        "candidate_moves": candidates,

        "top_games": data.get("topGames", [])
    }
