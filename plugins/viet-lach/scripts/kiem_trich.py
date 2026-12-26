#!/usr/bin/env python3
"""Tìm câu gốc nguyên văn trong PDF. In JSON: status (khop | khong_thay | chua_ro), page, note.

So chuỗi chữ và số liền nhau, bỏ qua dấu câu, dấu cách, xuống dòng và gạch nối.
Dùng "..." hoặc "[...]" cho phần lược bỏ; các đoạn phải nằm đúng thứ tự.
"""
import argparse
import json
import re
import subprocess
import unicodedata
from pathlib import Path

HIDDEN = re.compile("[\u200b-\u200d\u2060\ufeff\u00ad]")


def tokens(s):
    s = unicodedata.normalize("NFKC", HIDDEN.sub("", s)).lower()
    return re.findall(r"\w+", s)


def check(pdf, quote):
    raw = subprocess.run(["pdftotext", str(pdf), "-"], check=True, capture_output=True).stdout.decode("utf-8", "replace")
    words, pages = [], []
    for n, page in enumerate(raw.split("\f"), 1):
        t = tokens(page)
        words += t
        pages += [n] * len(t)
    total = max(1, raw.count("\f"))
    # Trang quét, hoặc lớp chữ hỏng (toàn ký tự lẻ): không kết luận được
    if len(words) < 20 * total or sum(len(w) == 1 for w in words) > 0.6 * len(words):
        return {"status": "chua_ro", "page": None, "note": "PDF không có lớp chữ đọc được. Phải nhìn trang bằng mắt."}
    parts = [t for t in (tokens(p) for p in re.split(r"\[?(?:\.{3}|…)\]?", quote)) if t]
    if sum(map(len, parts)) < 5:
        return {"status": "chua_ro", "page": None, "note": "Câu gốc quá ngắn để kiểm. Chép ít nhất 5 từ."}
    # Nối liền không dấu cách: gạch nối cuối dòng có thể là ngắt từ hoặc là gạch nối thật
    text = "".join(words)
    page_at = [p for w, p in zip(words, pages) for _ in w]
    at, first = 0, None
    for part in parts:
        i = text.find("".join(part), at)
        if i < 0:
            k = next((k for k in range(len(part) - 1, 2, -1) if text.find("".join(part[:k]), at) >= 0), 0)
            note = "Không có câu này trong PDF."
            if k:
                p = page_at[text.find("".join(part[:k]), at)]
                note = f"Chỉ khớp tới “{' '.join(part[max(0, k - 5):k])}” (trang PDF {p}), sau đó khác bản gốc."
            return {"status": "khong_thay", "page": None, "note": note}
        first = page_at[i] if first is None else first
        at = i + len("".join(part))
    return {"status": "khop", "page": first, "note": ""}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pdf", required=True, type=Path)
    ap.add_argument("--cau", required=True)
    a = ap.parse_args()
    print(json.dumps(check(a.pdf, a.cau), ensure_ascii=False))
