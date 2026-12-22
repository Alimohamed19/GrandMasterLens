import math


class game_accurcy:
    """
    بتحلل اللعبة مرة واحدة (بتبعت لها كل نقلة ونوعها)،
    وبعدين تطلب الدقة العامة أو دقة كل مرحلة في أي وقت.

    التقييم (cp) لازم يكون من وجهة نظر الأبيض (زي ما Stockfish بيرجعه).
    """

    WHITE = "white"
    BLACK = "black"

    OPENING = "opening"
    MIDDLEGAME = "middlegame"
    ENDGAME = "endgame"
    PHASES = (OPENING, MIDDLEGAME, ENDGAME)

    def __init__(self, opening_until=10, middlegame_until=30):
        self.opening_until = opening_until
        self.middlegame_until = middlegame_until
        self.moves = []

    # ---------- أدوات رياضية ----------
    @staticmethod
    def cp_to_win(cp):
        cp = max(-1000, min(1000, cp))
        return 50 + 50 * (2 / (1 + math.exp(-0.00368208 * cp)) - 1)

    @staticmethod
    def win_loss_to_accuracy(win_before, win_after):
        loss = max(0.0, win_before - win_after)
        acc = 103.1668 * math.exp(-0.04354 * loss) - 3.1669
        return max(0.0, min(100.0, acc))

    @staticmethod
    def _mate_to_cp(cp, mate):
        if mate is not None:
            return 10000 if mate > 0 else -10000
        return cp

    def _auto_phase(self, move_number):
        if move_number <= self.opening_until:
            return self.OPENING
        if move_number <= self.middlegame_until:
            return self.MIDDLEGAME
        return self.ENDGAME

    # ---------- الدالة الأولى: إدخال النقلات ----------
    def add_move(self, color, cp_before, cp_after, move_type,
                 san=None, phase=None, move_number=None,
                 mate_before=None, mate_after=None):
        """
        color: "white" أو "black"
        cp_before / cp_after: تقييم Stockfish (من وجهة نظر الأبيض)
        move_type: نوع النقلة اللي أنت حددته
        phase: "opening" / "middlegame" / "endgame" (اختياري)
        move_number: رقم النقلة الكاملة (اختياري، وإلا يتحسب من ترتيب الإدخال)
        """
        if phase is not None and phase not in self.PHASES:
            raise ValueError(f"phase لازم تكون واحدة من: {self.PHASES}")

        if move_number is None:
            move_number = len(self.moves) // 2 + 1

        # هل أنت حددت المرحلة بنفسك؟
        manual_phase = phase is not None
        if phase is None:
            phase = self._auto_phase(move_number)

        cp_before = self._mate_to_cp(cp_before, mate_before)
        cp_after = self._mate_to_cp(cp_after, mate_after)

        if color == self.BLACK:
            cp_before, cp_after = -cp_before, -cp_after

        win_before = self.cp_to_win(cp_before)
        win_after = self.cp_to_win(cp_after)

        self.moves.append({
            "color": color,
            "san": san,
            "type": move_type,
            "phase": phase,
            "manual_phase": manual_phase,
            "move_number": move_number,
            "cp_before": cp_before,
            "cp_after": cp_after,
            "win_before": win_before,
            "win_after": win_after,
            "win_loss": max(0.0, win_before - win_after),
            "accuracy": self.win_loss_to_accuracy(win_before, win_after),
            "cp_loss": max(0, cp_before - cp_after),
        })

    # ---------- تحديد حدود المراحل بعد التحليل ----------
    def set_phase_bounds(self, opening_end, middlegame_end, override_manual=False):
        """
        opening_end: رقم آخر نقلة كاملة في الافتتاح
        middlegame_end: رقم آخر نقلة كاملة في الوسط (وبعدها نهاية)
        override_manual: لو True يكتب فوق المراحل اللي حددتها يدويًا
        """
        if not (0 <= opening_end < middlegame_end):
            raise ValueError("لازم opening_end أصغر من middlegame_end")

        self.opening_until = opening_end
        self.middlegame_until = middlegame_end

        for m in self.moves:
            if m["manual_phase"] and not override_manual:
                continue
            m["phase"] = self._auto_phase(m["move_number"])
            m["manual_phase"] = False

    def phase_bounds(self):
        return {"opening_end": self.opening_until,
                "middlegame_end": self.middlegame_until}

    # ---------- الدالة التانية: الدقة ----------
    def accuracy(self, color=None, phase=None):
        """
        color: white / black / None (الاتنين)
        phase: opening / middlegame / endgame / None (اللعبة كلها)
        """
        ms = self._filter(color, phase)
        if not ms:
            return None
        return round(sum(m["accuracy"] for m in ms) / len(ms), 2)

    def accuracy_by_phase(self, color=None):
        return {p: self.accuracy(color, p) for p in self.PHASES}

    # ---------- دوال إضافية ----------
    def acpl(self, color=None, phase=None):
        ms = self._filter(color, phase)
        if not ms:
            return None
        return round(sum(m["cp_loss"] for m in ms) / len(ms), 2)

    def count_types(self, color=None, phase=None):
        result = {}
        for m in self._filter(color, phase):
            result[m["type"]] = result.get(m["type"], 0) + 1
        return result

    def moves_of_type(self, move_type, color=None, phase=None):
        return [m for m in self._filter(color, phase) if m["type"] == move_type]

    def worst_moves(self, n=3, color=None, phase=None):
        ms = self._filter(color, phase)
        return sorted(ms, key=lambda m: m["win_loss"], reverse=True)[:n]

    def weakest_phase(self, color=None):
        acc = {p: a for p, a in self.accuracy_by_phase(color).items() if a is not None}
        return min(acc, key=acc.get) if acc else None

    def move_report(self, index):
        return self.moves[index]

    def summary(self):
        def block(color):
            return {
                "accuracy": self.accuracy(color),
                "acpl": self.acpl(color),
                "by_phase": self.accuracy_by_phase(color),
                "types": self.count_types(color),
            }
        return {
            "total_moves": len(self.moves),
            "white": block(self.WHITE),
            "black": block(self.BLACK),
        }

    def reset(self):
        self.moves.clear()
        
    
    def estimated_performance(self, results, default_rating=1000):
        """
        حساب Performance Rating الفعلي بطريقة FIDE / Elo (Binary Search).
        يستخدم ±800 عند الفوز أو الخسارة بنسبة 100% وفق جدول FIDE الرسمي.
        """
        if not results:
            return None

        total_score = 0.0
        opponents = []

        for game in results:
            score = game.get("score")
            if isinstance(score, bool) or score not in (0, 0.5, 1):
                raise ValueError("score must be 0, 0.5 or 1")

            opp_rating = game.get("opponent_rating")
            if opp_rating is None:
                opp_rating = default_rating

            if isinstance(opp_rating, bool) or not isinstance(opp_rating, (int, float)):
                raise TypeError("opponent_rating must be numeric")

            total_score += score
            opponents.append(float(opp_rating))

        n = len(opponents)
        avg_rating = sum(opponents) / n

        # معيار FIDE الرسمي عند 100% و 0% هو ±800
        if total_score == n:
            return int(round(avg_rating + 800))
        if total_score == 0:
            return int(round(avg_rating - 800))

        # حدود بحث ديناميكية تضمن عدم انحصار النتيجة مهما كانت تقييمات الخصوم
        low = min(opponents) - 900.0
        high = max(opponents) + 900.0

        for _ in range(60):
            mid = (low + high) / 2.0
            expected_score = sum(
                1.0 / (1.0 + 10.0 ** ((opp - mid) / 400.0))
                for opp in opponents
            )
            if expected_score < total_score:
                low = mid
            else:
                high = mid

        return int(round((low + high) / 2.0))
    def _filter(self, color, phase=None):
        return [
            m for m in self.moves
            if (color is None or m["color"] == color)
            and (phase is None or m["phase"] == phase)
        ]