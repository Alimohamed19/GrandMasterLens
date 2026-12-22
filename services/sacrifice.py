import chess

# القيم المتعارف عليها (بالبيادق)
PIECE_VALUES = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
    chess.KING: 0,
}

PIECE_NAMES = {
    chess.KNIGHT: ("knight", "حصان"),
    chess.BISHOP: ("bishop", "فيل"),
    chess.ROOK: ("rook", "رخ"),
    chess.QUEEN: ("queen", "وزير"),
}


def _captured_piece(board: chess.Board, move: chess.Move):
    """القطعة المأكولة بالنقلة (يشمل الأخذ بالمرور En passant)."""
    if board.is_en_passant(move):
        return chess.Piece(chess.PAWN, not board.turn)
    return board.piece_at(move.to_square)


def _see(board: chess.Board, square: int):
    """
    Static Exchange Evaluation باستخدام النقلات القانونية الفعلية
    (يراعي الربط pins والكش وغيرها).
    يرجع (أفضل مكسب للاعب صاحب الدور من التبادل على المربع, قائمة القطع المأكولة).
    اللاعب ممكن يتوقف عن التبادل (مكسب 0).
    """
    candidates = []
    for mv in board.legal_moves:
        if mv.to_square != square or not board.is_capture(mv):
            continue
        if mv.promotion and mv.promotion != chess.QUEEN:
            continue
        attacker = board.piece_type_at(mv.from_square)
        order = 100 if attacker == chess.KING else PIECE_VALUES[attacker]
        candidates.append((order, mv))

    if not candidates:
        return 0, []

    least = min(o for o, _ in candidates)  # نأخذ بأقل قطعة قيمة أولاً
    best_val, best_seq = 0, []

    for order, mv in candidates:
        if order != least:
            continue
        captured = _captured_piece(board, mv)
        val = PIECE_VALUES[captured.piece_type]
        if mv.promotion:
            val += PIECE_VALUES[mv.promotion] - 1
        board.push(mv)
        sub_val, sub_seq = _see(board, square)
        board.pop()
        total = val - sub_val
        if total > best_val:
            best_val, best_seq = total, [captured] + sub_seq

    return best_val, best_seq


def check_sacrifice(board: chess.Board, move, min_diff: int = 2) -> dict:
    """
    تتحقق هل النقلة تضحية (سواء كانت blunder أو لا).

    المدخلات:
        board    : chess.Board (لا يتم تعديله)
        move     : chess.Move أو نص UCI/SAN
        min_diff : أقل خسارة مادية (بالبيادق) تعتبر تضحية. الافتراضي 2
                   (يعني حصان/فيل مقابل بيدق، أو رخ مقابل فيل/حصان...)

    المخرجات (dict):
        is_sacrifice : True / False
        material_diff: الخسارة المادية بالبيادق (0 لو مفيش خسارة)
        piece        : "knight" / "bishop" / "rook" / "queen" أو None
        piece_ar     : الاسم بالعربي أو None
    """
    board = board.copy(stack=False)

    if isinstance(move, str):
        try:
            move = board.parse_uci(move)
        except ValueError:
            move = board.parse_san(move)

    if move not in board.legal_moves:
        raise ValueError("النقلة غير قانونية في هذا الوضع")

    result = {"is_sacrifice": False, "material_diff": 0, "piece": None, "piece_ar": None}
    mover = board.turn

    # المكسب المباشر من النقلة نفسها
    captured = _captured_piece(board, move)
    gain = PIECE_VALUES[captured.piece_type] if captured else 0
    if move.promotion:
        gain += PIECE_VALUES[move.promotion] - 1

    board.push(move)

    # الكش مات ليس تضحية
    if board.is_checkmate():
        return result

    # أفضل رد للخصم على مربع الوصول
    opp_gain, seq = _see(board, move.to_square)
    net = gain - opp_gain
    if net >= 0:
        return result

    loss = -net
    lost = [p for p in seq
            if p.color == mover and p.piece_type in PIECE_NAMES]
    if not lost:
        return result

    sacrificed = max(lost, key=lambda p: PIECE_VALUES[p.piece_type]).piece_type
    result["material_diff"] = loss
    if loss >= min_diff:
        result["is_sacrifice"] = True
        result["piece"], result["piece_ar"] = PIECE_NAMES[sacrificed]
    return result


if __name__ == "__main__":
    tests = [
        # (FEN, move, expected_sacrifice, expected_piece)
        ("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", "Qh5", False, None),
        ("rnbqkbnr/ppp2ppp/8/3pp3/4P3/3B4/PPPP1PPP/RNBQK1NR w KQkq - 0 3", "Bb5+", False, None),
        # وزير يأخذ بيدق محمي ببيدق
        ("rnbqkbnr/ppp2ppp/8/3pp3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3", "Nxe5", False, None),
        # وزير يأخذ بيدق محمي ببيدق
        ("4k3/8/2p5/1p6/8/8/8/1Q2K3 w - - 0 1", "Qxb5", True, "queen"),
        # فيل يأخذ h7 ويؤخذ بالملك
        ("r1bq1rk1/pppn1ppp/4pn2/3p4/1bPP4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 8", "Bxh7+", True, "bishop"),
        # رخ يأخذ حصان محمي ببيدق
        ("4k3/8/2p5/3n4/8/8/8/3RK3 w - - 0 1", "Rxd5", True, "rook"),
        # أخذ حصان غير محمي (مش تضحية)
        ("4k3/8/2n5/3n4/8/8/8/3RK3 w - - 0 1", "Rxd5", False, None),
    ]
    for fen, mv, exp, piece in tests:
        b = chess.Board(fen)
        try:
            print(mv, check_sacrifice(b, mv), "| expected:", exp, piece)
        except Exception as e:
            print(mv, "ERR", e)