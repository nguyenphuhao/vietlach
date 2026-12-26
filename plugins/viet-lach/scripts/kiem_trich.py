#!/usr/bin/env python3
"""Tìm câu gốc nguyên văn trong PDF. In JSON: status (khop | khac_dau | khong_thay | chua_ro), page, note, luoc.

So chuỗi chữ và số liền nhau, bỏ qua dấu câu, dấu cách, xuống dòng và gạch nối.
Dấu làm đổi số liệu (âm, thập phân, %, < > = ±) thì phải giống bản gốc.
Dùng "..." hoặc "[...]" cho phần lược bỏ; các đoạn phải đúng thứ tự và ở gần nhau. luoc là chữ đã bị lược.
"""
import argparse
import json
import re
import subprocess
import unicodedata
from pathlib import Path

HIDDEN = re.compile("[\u200b-\u200d\u2060\ufeff\u00ad]")


MAX_GAP = 60  # số từ được lược giữa hai đoạn; xa hơn thì không còn là một câu
MINUS = r"(?<![\w.,)%])[-−–](?=[.,]?\d)"
SIGN = re.compile(rf"(\w+)|({MINUS}|[<>≤≥=±%]|(?<=\d)[.,](?=\d))")
RISKY = {"not", "no", "never", "without", "neither", "nor", "only", "unless", "except", "may", "might", "could", "if", "when",
         "không", "chưa", "chẳng", "chỉ", "trừ", "nếu", "khi", "có thể"}


def scan(s):
    """[(từ, dấu đứng ngay trước từ đó)], dấu còn lại ở cuối, và chữ gốc của từng từ kèm phần đứng trước nó."""
    out, pre, raw, at = [], "", [], 0
    s = unicodedata.normalize("NFKC", HIDDEN.sub("", s))
    for m in SIGN.finditer(s):
        if m.group(1):
            out.append((m.group(1).lower(), pre))
            raw.append(s[at:m.end()])
            at = m.end()
            pre = ""
        else:
            pre += {"−": "-", "–": "-", ",": "."}.get(m.group(2), m.group(2))
    return out, pre, raw


def signs_differ(quote, tail, source, after):
    """Dấu trong câu chép có khác bản gốc không. Ở hai đầu câu, chỉ bắt dấu âm bị bỏ hoặc dấu được thêm vào."""
    if "".join(p for _, p in quote[1:]) != "".join(p for _, p in source[1:]):
        return True
    q, s = quote[0][1], source[0][1]
    return ("-" in q) != ("-" in s) or not s.endswith(q) or not after.startswith(tail)


def show(raw):
    return re.sub(r"\s+", " ", "".join(raw)).strip(" ,;:.")


def check(pdf, quote):
    raw = subprocess.run(["pdftotext", str(pdf), "-"], check=True, capture_output=True).stdout.decode("utf-8", "replace")
    source, pages, originals = [], [], []
    for n, page in enumerate(raw.split("\f"), 1):
        t, _, raw_words = scan(page)
        source += t
        originals += raw_words
        pages += [n] * len(t)
    words = [w for w, _ in source]
    total = max(1, raw.count("\f"))
    # Trang quét, hoặc lớp chữ hỏng (toàn ký tự lẻ): không kết luận được
    if len(words) < 20 * total or sum(len(w) == 1 for w in words) > 0.6 * len(words):
        return {"status": "chua_ro", "page": None, "note": "PDF không có lớp chữ đọc được. Phải nhìn trang bằng mắt."}
    scanned = [p for p in (scan(p) for p in re.split(r"\[?(?:\.{3}|…)\]?", quote)) if p[0]]
    parts = [[w for w, _ in t] for t, *_ in scanned]
    if sum(map(len, parts)) < 5:
        return {"status": "chua_ro", "page": None, "note": "Câu gốc quá ngắn để kiểm. Chép ít nhất 5 từ."}
    if len(parts) > 1 and min(map(len, parts)) < 3:
        return {"status": "chua_ro", "page": None, "note": "Mỗi đoạn giữa hai dấu ... cần ít nhất 3 từ."}
    # Nối liền không dấu cách: gạch nối cuối dòng có thể là ngắt từ hoặc là gạch nối thật
    text = "".join(words)
    word_at = [k for k, w in enumerate(words) for _ in w]
    page_at = [pages[k] for k in word_at]

    def chain(start):
        """Vị trí (từ đầu, từ cuối) của từng đoạn, tính từ chỗ start trong text."""
        spans, at = [], start
        for part in parts:
            i = text.find("".join(part), at)
            if i < 0:
                return None
            at = i + len("".join(part))
            spans.append((word_at[i], word_at[at - 1]))
        return spans

    found, start = [], text.find("".join(parts[0]))
    while start >= 0:
        spans = chain(start)
        if not spans:
            break
        found.append(spans)
        start = text.find("".join(parts[0]), start + 1)
    if found:
        def same(spans):
            return not any(signs_differ(t, tail, source[a:b + 1], source[b + 1][1] if b + 1 < len(source) else "%")
                           for (t, tail, _), (a, b) in zip(scanned, spans))

        def gaps(spans):
            return [originals[x[1] + 1:y[0]] for x, y in zip(spans, spans[1:])]

        # Câu có thể xuất hiện nhiều lần: ưu tiên chỗ đúng dấu, rồi chỗ lược ít nhất
        best = min(found, key=lambda s: (max(map(len, gaps(s)), default=0) > MAX_GAP, not same(s), sum(map(len, gaps(s)))))
        page = pages[best[0][0]]
        skipped = gaps(best)
        far = max(map(len, skipped), default=0)
        if far > MAX_GAP:
            return {"status": "chua_ro", "page": page, "note": f"Các đoạn cách nhau tới {far} từ, không phải một câu. Kiểm từng đoạn riêng."}
        if not same(best):
            original = show(originals[best[0][0]:best[-1][1] + 1])
            return {"status": "khac_dau", "page": page, "note": f"Chữ khớp nhưng dấu trong số liệu khác bản gốc. Trong bản gốc: “{original}”. Nhìn trang bằng mắt: có khi PDF lưu sai ký hiệu."}
        if not skipped:
            return {"status": "khop", "page": page, "note": ""}
        cut = [show(g) for g in skipped]
        note = "Phần đã lược: " + " | ".join(f"“{c}”" for c in cut) + "."
        risky = sorted({w for c in cut for w in RISKY if re.search(rf"(?<!\w){w}(?!\w)", c, re.I)})
        if risky:
            note += f" Có thể đổi nghĩa vì đã lược: {', '.join(risky)}. Chép lại cho đủ."
        return {"status": "khop", "page": page, "note": note, "luoc": cut}

    at = 0
    for part in parts:
        i = text.find("".join(part), at)
        if i < 0:
            k = next((k for k in range(len(part) - 1, 2, -1) if text.find("".join(part[:k]), at) >= 0), 0)
            note = "Không có câu này trong PDF."
            if k:
                p = page_at[text.find("".join(part[:k]), at)]
                note = f"Chỉ khớp tới “{' '.join(part[max(0, k - 5):k])}” (trang PDF {p}), sau đó khác bản gốc."
            return {"status": "khong_thay", "page": None, "note": note}
        at = i + len("".join(part))
    return {"status": "khong_thay", "page": None, "note": "Không có câu này trong PDF."}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pdf", required=True, type=Path)
    ap.add_argument("--cau", required=True)
    a = ap.parse_args()
    print(json.dumps(check(a.pdf, a.cau), ensure_ascii=False))
