import chess.pgn

# فتح ملف الـ PGN
with open("game.pgn") as pgn_file:
    game = chess.pgn.read_game(pgn_file)

# -------------------------------------------------------------
# 1. استخراج البيانات الأساسية (Headers)
# -------------------------------------------------------------
white_player = game.headers.get("White", "N/A")
black_player = game.headers.get("Black", "N/A")

white_elo = game.headers.get("WhiteElo", "N/A")
black_elo = game.headers.get("BlackElo", "N/A")

site = game.headers.get("Site", "N/A")
result = game.headers.get("Result", "N/A") # مثلاً: 1-0 أو 0-1 أو 1/2-1/2
time_control = game.headers.get("TimeControl", "N/A") # نظام الوقت

print(f"اللاعب الأبيض: {white_player} ({white_elo})")
print(f"اللاعب الأسود: {black_player} ({black_elo})")
print(f"الموقع: {site}")
print(f"النتيجة الرقمية: {result}")

# -------------------------------------------------------------
# 2. معرفة طريقة الخسارة / سبب انتهاء الجيم (Termination)
# -------------------------------------------------------------
# Chess.com و Lichess يضعان سبب الانتهاء في وسم اسمه "Termination"
termination = game.headers.get("Termination", "غير محدد")
print(f"طريقة انتهاء الجيم: {termination}")
# أمثلة لما سيعوده الوسم:
# - "Normal" / "Time forfeit" (خسارة بالوقت)
# - "Won by resignation" (انسحاب)
# - "Won by checkmate" (كش مات)
# - "Draw by repetition" / "Draw by stalemate" (تعادل)

# -------------------------------------------------------------
# 3. استخراج الوقت المتبقي لكل نقلة
# -------------------------------------------------------------
node = game
print("\n--- تتبع أوقات النقلات ---")
while node.variations:
    next_node = node.variation(0) # النقلة التالية
    move = next_node.move # النقلة بترميز النقلات
    
    # الحصول على وقت الساعة المتبقي المكتوب في تعليق النقلة
    clock_time = next_node.clock() # يرجع الوقت بالثواني
    
    if clock_time is not None:
        minutes = int(clock_time // 60)
        seconds = int(clock_time % 60)
        print(f"النقلة: {move} | الوقت المتبقي: {minutes}:{seconds:02d}")
    
    node = next_node