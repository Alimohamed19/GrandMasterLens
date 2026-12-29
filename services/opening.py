# pip install chess requests
# from opening import analyze_pgn
import csv, io ,  pickle
from functools import lru_cache
import chess.pgn, requests
from pathlib import Path

BASE = "https://raw.githubusercontent.com/lichess-org/chess-openings/master/"
CACHE = Path(__file__).parent.parent / "data" / "opening_book.pkl"

@lru_cache(maxsize=1)
def load_book():
    if CACHE.exists():
        return pickle.loads(CACHE.read_bytes())
    names, book = {}, set()
    for letter in "abcde":
        r = requests.get(BASE + letter + ".tsv", timeout=30)
        r.raise_for_status()
        for row in csv.DictReader(io.StringIO(r.text), delimiter="\t", quoting=csv.QUOTE_NONE):
            board = chess.Board()
            for token in row["pgn"].split():
                if token.endswith("."):   # رقم النقلة
                    continue
                board.push_san(token)
                book.add(board.epd())
            names[board.epd()] = (row["eco"], row["name"])
    CACHE.write_bytes(pickle.dumps((names, book)))
    return names, book

def analyze_pgn(pgn_text):
    """Take one game as PGN text, return its opening data as a dict."""
    game = chess.pgn.read_game(io.StringIO(pgn_text))
    if game is None or game.errors or not game.variations:
        raise ValueError("Invalid or empty PGN")
    names, book = load_book()
    board = game.board()
    history, last, left = [], {"White": None, "Black": None}, None
    for move in game.mainline_moves():
        side = "White" if board.turn else "Black"
        label = f"{board.fullmove_number}{'.' if board.turn else '...'} {board.san(move)}"
        board.push(move)
        key = board.epd()
        if key in names and (not history or (history[-1]["eco"], history[-1]["name"]) != names[key]):
            eco, name = names[key]
            history.append({"move": label, "eco": eco, "name": name})
        if left is None:
            if key in book:
                last[side] = label
            else:
                left = {"side": side, "move": label}
    final = history[-1] if history else None
    return {
        "white": game.headers.get("White"),
        "black": game.headers.get("Black"),
        "eco": final["eco"] if final else None,
        "opening": final["name"] if final else None,
        "variations": history,
        "last_book_move": {"white": last["White"], "black": last["Black"]},
        "first_out_of_book": left,
    }
