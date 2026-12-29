from services.game_analysis import analyses

pgn_text = """[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.10.18"]
[Round "?"]
[White "Guest6572904791"]
[Black "Guest8726514665"]
[Result "0-1"]
[TimeControl "600"]
[WhiteElo "800"]
[BlackElo "800"]
[Termination "Guest8726514665 won - game abandoned"]
[Link "https://www.chess.com/game/185547229954?move=55"]

1. d4 {[%clk 0:09:59.9][%timestamp 1]} 1... Nf6 {[%clk 0:09:57.4][%timestamp
26]} 2. Bf4 {[%clk 0:09:46][%timestamp 139]} 2... d5 {[%clk
0:09:42.1][%timestamp 153]} 3. Nc3 {[%clk 0:09:21.6][%timestamp 244]} 3... e6
{[%clk 0:09:25.7][%timestamp 164]} 4. a3 {[%clk 0:09:08.7][%timestamp 129]} 4...
a6 {[%clk 0:09:11.4][%timestamp 143]} 5. e3 {[%clk 0:08:49.5][%timestamp 192]}
5... c5 {[%clk 0:09:02][%timestamp 94]} 6. dxc5 {[%clk 0:08:42.6][%timestamp
69]} 6... Bxc5 {[%clk 0:08:56.8][%timestamp 52]} 7. Bxb8 {[%clk
0:08:39.7][%timestamp 29]} 7... Rxb8 {[%clk 0:08:51.8][%timestamp 50]} 8. Nf3
{[%clk 0:08:35.5][%timestamp 42]} 8... b5 {[%clk 0:08:37.7][%timestamp 141]} 9.
Bd3 {[%clk 0:08:26.6][%timestamp 89]} 9... Bb7 {[%clk 0:08:25.2][%timestamp
125]} 10. O-O {[%clk 0:08:19][%timestamp 76]} 10... O-O {[%clk
0:08:20][%timestamp 52]} 11. a4 {[%clk 0:08:03][%timestamp 160]} 11... b4 {[%clk
0:07:06.3][%timestamp 737]} 12. Ne2 {[%clk 0:07:45.5][%timestamp 175]} 12... Qe7
{[%clk 0:06:48.7][%timestamp 176]} 13. b3 {[%clk 0:07:42.5][%timestamp 30]}
13... e5 {[%clk 0:06:33.1][%timestamp 156]} 14. Bf5 {[%clk 0:07:25.8][%timestamp
167]} 14... g6 {[%clk 0:05:48.8][%timestamp 443]} 15. Bh3 {[%clk
0:07:21.2][%timestamp 46]} 15... Rbd8 {[%clk 0:05:10.8][%timestamp 380]} 16. c4
{[%clk 0:06:33.3][%timestamp 479]} 16... dxc4 {[%clk 0:04:33.3][%timestamp 375]}
17. Qc2 {[%clk 0:06:19.6][%timestamp 137]} 17... Bxf3 {[%clk
0:04:08.3][%timestamp 250]} 18. gxf3 {[%clk 0:06:15.7][%timestamp 39]} 18... c3
{[%clk 0:03:53.7][%timestamp 146]} 19. Bg2 {[%clk 0:05:44.8][%timestamp 309]}
19... Rd2 {[%clk 0:03:35.8][%timestamp 179]} 20. Qc1 {[%clk
0:04:39.6][%timestamp 652]} 20... Rxe2 {[%clk 0:03:27.6][%timestamp 82]} 21. Rd1
{[%clk 0:04:31.1][%timestamp 85]} 21... Rd8 {[%clk 0:02:37.3][%timestamp 503]}
22. Bf1 {[%clk 0:04:27.7][%timestamp 34]} 22... Rxd1 {[%clk
0:02:21.7][%timestamp 156]} 23. Qxd1 {[%clk 0:04:25][%timestamp 27]} 23... Rd2
{[%clk 0:02:06.8][%timestamp 149]} 24. Qc1 {[%clk 0:04:21.2][%timestamp 38]}
24... e4 {[%clk 0:01:42][%timestamp 248]} 25. f4 {[%clk 0:04:14.9][%timestamp
63]} 25... Ng4 {[%clk 0:01:29.3][%timestamp 127]} 26. h3 {[%clk
0:04:07.9][%timestamp 70]} 26... Nxe3 {[%clk 0:01:22.9][%timestamp 64]} 27. fxe3
{[%clk 0:04:05.6][%timestamp 23]} 27... Bxe3+ {[%clk 0:01:17.7][%timestamp 52]}
28. Kh1 {[%clk 0:04:01.8][%timestamp 38]} 28... Rh2+ {[%clk
0:00:54.6][%timestamp 231]} (28... Qh4 29. Qe1 Qxf4 30. Be2 c2 31. Qf1 Bf2 32.
Bg4 h5 33. Be2 Rxe2 34. Qxe2 c1=Q+ 35. Rxc1 Qxc1+ 36. Kh2 Qg1#) 0-1
"""



with analyses(pgn_text, r"C:\stockfish\stockfish-windows-x86-64-universal.exe" ) as a:
    a.analyze(progress=lambda done, total: print(f"{done}/{total}"))
    print(a.summary())

    node = a.node_at(8)                  # بعد 8 أنصاف نقلات
    report, node2 = a.play("h3", node)   # تفريعة وتحليل سريع
    print(report["label"], a.suggestions(node2))
    
    from pprint import pprint

    pprint(report, sort_dicts=False)
    pprint(a.suggestions(node2), sort_dicts=False)