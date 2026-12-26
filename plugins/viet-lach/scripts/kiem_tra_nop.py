#!/usr/bin/env python3
"""Kiểm tra bản PDF trước khi nộp: số trang, số chữ từng mục, placeholder, trích dẫn và danh mục.

Kết quả so khớp trích dẫn là gợi ý để đọc lại, không phải kết luận.
"""
import argparse
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

PLACEHOLDER = re.compile(
    r"\[[^\]\n]{0,80}(?:điền|bổ sung|cần|todo|tên|xx)[^\]\n]{0,80}\]|\bTODO\b|\bTBD\b|X{3,}|\?{3,}|…{2,}|_{4,}|lorem ipsum"
    r"|Error! (?:Bookmark|Reference)[^\n]*", re.I)
# Google Docs xuất PDF kèm các ký tự ẩn này, làm tiêu đề trông giống mà không khớp
HIDDEN = re.compile("[\u200b-\u200d\u2060\ufeff\u00ad]")
YEAR = r"(?:(?:19|20)\d{2}[a-z]?|n\.d\.|k\.n\.)"
# Nhãn và câu hỏi do skill viết trong Claude Doc, xem references/claude-docs.md
LABEL = re.compile(r"\((?:Claude\s+gợi|cần\s+nguồn|từ\s+hồ\s+sơ|cần\s+bạn\s+kể)\)|(?m:^)[\s\-•●*]*(?:Hỏi|Đề\s+cần|Vào\s+bài|Luận\s+điểm\s+lúc\s+này)\s*:[^\n]{0,40}|Hỏi\s+sau\s+khi\s+xong\s+mục")
# Từ đầu câu viết hoa, dính vào tên trong trích dẫn dạng kể
LEAD = re.compile(r"^(?:.*\s)?(?:(?:Theo|Như|Xem|Còn|Nhưng|Tuy|Khi|Trong|Và|Với|Ở|Sau|Trước|The|In|According|See|By)\s+)+")


def norm(s):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", s)).strip().lower()


def capitals(who):
    return [w for w in re.findall(r"[^\W\d_][\w'-]+", who) if w[0].isupper()]


def persons(who):
    who = re.sub(r"(?:và |& )?cộng sự|et al\.?", " ", who)
    return [p.strip(" .") for p in re.split(r",|&|\bvà\b|\band\b", who) if capitals(p)]


def named(person, authors):
    """Tên trong bài có khớp phần tác giả của một mục không; "Trần Thị Bình" khớp "Trần, T. B."."""
    if re.search(rf"(?<!\w){re.escape(person)}(?!\w)", authors, re.I):
        return True
    ws = capitals(person)
    for w in ws if len(ws) > 1 else []:
        rest = {x[0] for x in ws if x != w}
        for m in re.finditer(rf"(?<!\w){re.escape(w)},\s*((?:[^\W\d_]\.[\s-]*)+)", authors):
            initials = set(re.findall(r"[^\W\d_]", m.group(1)))
            if initials <= rest or rest <= initials:
                return True
    return False


def entries_of(ref_text):
    """[(phần tác giả, các năm)] của từng mục kiểu tác giả–năm."""
    out, at = [], 0
    text = re.sub(r"https?://\S+", ". ", ref_text)
    for m in re.finditer(rf"(?<!\w)\(([^()]*{YEAR}[^()]*)\)", text):
        before = text[at:m.start()].strip()
        # Tác giả đứng sau dấu chấm kết thúc mục trước; dấu chấm của chữ viết tắt (J.) thì không tính
        who = re.split(r"(?:(?<=[^\W_]{2})|(?<=\d))[.]\s+", re.sub(r"(?<=[^\W_]{2})[.]$", "", before))[-1].strip(" ,")
        at = m.end()
        if who:
            out.append((who, tuple(re.findall(YEAR, m.group(1)))))
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pdf", required=True, type=Path)
    ap.add_argument("--muc", action="append", default=[], help="tiêu đề mục, đúng thứ tự trong bài (lặp lại được)")
    ap.add_argument("--danh-muc", default="TÀI LIỆU THAM KHẢO", help="tiêu đề danh mục tài liệu")
    a = ap.parse_args()

    raw = subprocess.run(["pdftotext", "-layout", str(a.pdf), "-"], check=True, capture_output=True).stdout.decode("utf-8", "replace")
    raw = unicodedata.normalize("NFC", HIDDEN.sub("", raw))
    pages = raw.split("\f")
    if pages and not pages[-1].strip():
        pages.pop()
    if not any(p.strip() for p in pages):
        sys.exit("PDF không có lớp chữ, không kiểm được.")
    rows = [(i, line) for i, p in enumerate(pages, 1) for line in p.splitlines()]
    print(f"Tổng số trang PDF: {len(pages)}")
    info = subprocess.run(["pdfinfo", str(a.pdf)], capture_output=True).stdout.decode("utf-8", "replace")
    size = re.search(r"Page size:\s*([\d.]+) x ([\d.]+)", info)
    if size:
        w, h = (float(x) for x in size.groups())
        print(f"Khổ giấy: {w / 72 * 2.54:.1f} x {h / 72 * 2.54:.1f} cm" + (" (A4)" if abs(w - 595) < 3 and abs(h - 842) < 3 else " (KHÔNG phải A4)"))

    # Tiêu đề: lấy lần xuất hiện CUỐI, vì lần đầu thường nằm trong mục lục
    def locate(title, after=-1):
        hits = [n for n, (_, l) in enumerate(rows) if n > after and norm(l) == norm(title)]
        return hits[-1] if hits else None

    refs_at = locate(a.danh_muc)
    if refs_at is None:
        refs_at = locate("DANH MỤC " + a.danh_muc)
    marks = [(t, locate(t)) for t in a.muc]
    for t, n in marks:
        if n is None:
            print(f"KHÔNG THẤY MỤC: {t}")
    found = sorted([(n, t) for t, n in marks if n is not None] + ([(refs_at, a.danh_muc)] if refs_at is not None else []))
    found = list(dict.fromkeys(found))
    if found:
        print("\nMục | trang PDF | số chữ (đếm theo khoảng trắng, không tính tiêu đề và số trang)")
    for k, (n, t) in enumerate(found):
        end = found[k + 1][0] if k + 1 < len(found) else len(rows)
        body = [l for _, l in rows[n + 1:end] if not re.fullmatch(r"\s*\d{1,3}\s*", l)]
        last = max((p for p, l in rows[n:end] if l.strip()), default=rows[n][0])
        print(f"{t} | {rows[n][0]}–{last} | {sum(len(l.split()) for l in body)}")

    print("\nPlaceholder còn sót:")
    ph = [(p, m.group(0)) for p, l in rows for m in PLACEHOLDER.finditer(l)]
    print("\n".join(f"  trang {p}: {t}" for p, t in ph) or "  không thấy")

    print("\nNhãn của Claude Doc còn sót:")
    labels = [(p, re.sub(r"\s+", " ", m.group(0)).strip()) for p, text in enumerate(pages, 1) for m in LABEL.finditer(text)]
    print("\n".join(f"  trang {p}: {t}" for p, t in labels) or "  không thấy")
    if labels:
        print("  Số chữ ở trên có tính cả các dòng này: xoá đi rồi đếm lại.")

    print("\nTrích dẫn và danh mục (cần đọc lại bằng mắt):")
    if refs_at is None:
        print(f"  KHÔNG THẤY danh mục '{a.danh_muc}'")
        return
    heads = {n for n, _ in found}
    body = re.sub(r"\s+", " ", " ".join("." if n in heads else l for n, (_, l) in enumerate(rows[:refs_at])))
    refs_end = min((n for n, _ in found if n > refs_at), default=len(rows))
    ref_text = re.sub(r"\s+", " ", " ".join(l for _, l in rows[refs_at + 1:refs_end]))

    listed = set(re.findall(r"\[(\d{1,3})\]", ref_text))
    if listed:  # kiểu đánh số: [1], [1, tr. 5], [1; 3]
        used = {n for g in re.findall(r"\[(\d{1,3}[^\]]*)\]", body)
                for part in g.split(";") for n in re.findall(r"^\s*(\d{1,3})\b", part)}
        order = lambda xs: ", ".join(f"[{x}]" for x in sorted(xs, key=int)) or "không"
        print(f"  Kiểu đánh số, danh mục có {len(listed)} tài liệu.")
        print("  Trích trong bài nhưng không có trong danh mục: " + order(used - listed))
        print("  Có trong danh mục nhưng chưa thấy trích: " + order(listed - used))
        return
    cites = set()
    for group in re.findall(rf"\(([^()]*?{YEAR}[^()]*)\)", body):
        for part in group.split(";"):
            m = re.match(rf"\s*(?:xem |theo |trích theo |see )?(\D+?),?\s*({YEAR})", part, re.I)
            if m and re.search(r"\w", m.group(1)):
                cites |= {(m.group(1).strip(" ,"), y) for y in re.findall(rf"(?<![\w.]){YEAR}", part)}
    for m in re.finditer(rf"([^\W\d_][\w.'-]*(?: (?:và|&|and|cộng sự|et al\.|[^\W\d_a-z][\w.'-]*))*)\s*\(({YEAR})", body):
        who = LEAD.sub("", m.group(1))
        if any(w[0].isupper() for w in who.split()):
            cites.add((who, m.group(2)))

    entries = entries_of(ref_text)
    exact = {c: [e for e in entries if c[1] in e[1] and all(named(p, e[0]) for p in persons(c[0]))] for c in cites}
    left = sorted(c for c in cites if not exact[c])
    kin = {c: next((e[0] for e in entries if c[1] in e[1] and any(w in e[0] for w in capitals(c[0]))), None) for c in left}
    print(f"  Tìm được {len(cites)} trích dẫn trong bài.")
    print("  Trích trong bài nhưng chưa khớp danh mục: " + ("; ".join(f"{w}, {y}" for w, y in left if not kin[w, y]) or "không"))
    print("  Trùng họ và năm nhưng khác tên: " + ("; ".join(f"{w}, {y} (danh mục ghi {kin[w, y]})" for w, y in left if kin[w, y]) or "không"))
    used = [e for es in exact.values() for e in es]
    print("  Có trong danh mục nhưng chưa thấy trích: " + ("; ".join(f"{who}, {'/'.join(ys)}" for who, ys in entries if (who, ys) not in used) or "không"))
    print("  Máy có thể bỏ sót: vẫn phải tự đọc từng trích dẫn, so tên và từng năm với danh mục.")


if __name__ == "__main__":
    main()
