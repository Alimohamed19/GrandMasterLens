const MARKS = /[\u064B-\u0652\u0670\u0640]/g; // تشكيل + تطويل + ألف خنجرية

// عربي -> صوت (حروف كبيرة = أصوات مركبة)
const AR = {
    ا: "a", أ: "a", إ: "a", آ: "a", ى: "a", ة: "a", ع: "a", ء: "",
    ؤ: "u", و: "u", ئ: "i", ي: "i",
    ب: "b", ت: "t", ط: "t", ث: "s", س: "s", ص: "s",
    ج: "j", ح: "h", ه: "h", خ: "X", غ: "X",
    د: "d", ض: "d", ذ: "z", ز: "z", ظ: "z",
    ر: "r", ش: "S", ف: "f", ق: "k", ك: "k",
    ل: "l", م: "m", ن: "n",
};

// إنجليزي -> صوت
const LAT = {
    a: "a", e: "a", i: "i", o: "u", u: "u", y: "i", w: "u",
    b: "b", p: "b", v: "f", f: "f", c: "k", k: "k", q: "k",
    g: "j", j: "j", x: "ks", z: "z", s: "s", d: "d", t: "t",
    h: "h", m: "m", n: "n", l: "l", r: "r",
};

// تنضيف بسيط (الشكل الحرفي)
const norm = (s) =>
    String(s).toLowerCase().replace(MARKS, "")
        .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
        .trim();

// بصمة صوتية كاملة (فيها الحروف المتحركة بعد توحيدها)
function phonetic(s) {
    s = String(s).toLowerCase().replace(MARKS, "")
        .replace(/sch|sh|ch/g, "S")
        .replace(/kh|gh/g, "X")
        .replace(/ph/g, "f")
        .replace(/th/g, "s").replace(/dh/g, "z")
        .replace(/ck/g, "k").replace(/qu/g, "ku")
        .replace(/c(?=[eiy])/g, "s");

    let out = "";
    for (const c of s) out += AR[c] ?? LAT[c] ?? c;
    return out.replace(/(.)\1+/g, "$1"); // Mohammed -> Mohamed
}

// هيكل الحروف الساكنة بس (من غير حروف متحركة)
const skeleton = (p) => p.replace(/[aiu]/g, "").replace(/(.)\1+/g, "$1");

const wordStart = (key, q) => key.startsWith(q) || key.includes(" " + q);

function isSubseq(q, key) {
    let i = 0;
    for (let j = 0; j < key.length && i < q.length; j++) if (key[j] === q[i]) i++;
    return i === q.length;
}

class SmartSearch {
    constructor(items, getText = (x) => x) {
        this.items = items;
        // التجهيز مرة واحدة بس
        this.index = items.map((x) => {
            const text = getText(x);
            const ph = phonetic(text);
            return { raw: norm(text), ph, sk: skeleton(ph) };
        });
    }

    static score(q, d) {
        // 1) تطابق حرفي
        if (d.raw === q.raw) return 100;
        if (d.raw.startsWith(q.raw)) return 95;
        if (wordStart(d.raw, q.raw)) return 90;
        if (d.raw.includes(q.raw)) return 80;
        // 2) تطابق صوتي (بيشمل الحروف المتحركة)
        if (d.ph === q.ph) return 88;
        if (d.ph.startsWith(q.ph)) return 85;
        if (wordStart(d.ph, q.ph)) return 82;
        if (d.ph.includes(q.ph)) return 75;
        // 3) تطابق على الحروف الساكنة بس (يتجاهل الحروف المتحركة)
        if (q.sk) {
            if (d.sk === q.sk) return 70;
            if (d.sk.startsWith(q.sk)) return 65;
            if (wordStart(d.sk, q.sk)) return 62;
            if (d.sk.includes(q.sk)) return 55;
            // 4) بحث ضبابي: الحروف بالترتيب
            if (q.sk.length >= 2 && isSubseq(q.sk, d.sk)) return 40;
        }
        return 0;
    }

    search(query, limit = Infinity) {
        const raw = norm(query);
        if (!raw) return this.items.slice(0, limit);
        const ph = phonetic(query);
        const q = { raw, ph, sk: skeleton(ph) };

        const scored = [];
        for (let i = 0; i < this.index.length; i++) {
            const s = SmartSearch.score(q, this.index[i]);
            if (s) scored.push({ s, len: this.index[i].raw.length, item: this.items[i] });
        }
        scored.sort((a, b) => b.s - a.s || a.len - b.len);
        return scored.slice(0, limit).map((x) => x.item);
    }
}

