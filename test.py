from services.opening import analyze_pgn
from services.move_exploral import analyze_opening_explorer


pgn = "1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 4. d3 Bc5 5. Bg5 d6 6. Nd5 O-O 7. Nxf6+ gxf6 8. Bh6 Re8 9. Be2 Bd4 10. Nxd4 Nxd4 11. Bg4 Kh8 12. Bxc8 Qxc8 13. c3 Ne6 14. Qh5 Nf4 15. Qxf7 Qe6 16. Qg7# 1-0"


result = analyze_pgn(pgn)

print("Opening:", result["opening"])
print("ECO:", result["eco"])

explorer = analyze_opening_explorer(
    pgn,
    after_plies=6,
    moves=15,
    top_games=5
)

print("\nPosition:", explorer["position"])

print("\nStatistics:")
for k, v in explorer["statistics"].items():
    print(k, ":", v)

print("\nCandidate Moves:")
for move in explorer["candidate_moves"]:
    print(move)

print("\nTop Games:")
for game in explorer["top_games"]:
        print(game)
