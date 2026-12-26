import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";

// Thay pdftotext bằng chữ cho sẵn, như kiem-trich.test.mjs.
const dir = path.resolve(import.meta.dirname, "../scripts");
const run = (text) => {
  const py = `import sys;sys.path.insert(0,${JSON.stringify(dir)});import kiem_tra_nop as k
class R: stdout=sys.argv[1].encode()
k.subprocess.run=lambda *a,**b:R
sys.argv=["k","--pdf","x","--muc","1. MỞ ĐẦU"]
k.main()`;
  const r = spawnSync("python3", ["-c", py, text], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const line = (out, re) => out.split("\n").find((l) => re.test(l)) ?? "";

test("nhãn và câu hỏi của Claude Doc còn sót trong bài nộp, kể cả khi bị xuống dòng", () => {
  const out = run("1. MỞ ĐẦU\nÝ một (cần\nnguồn). Ý hai (Claude gợi). Ý ba (cần bạn kể). Ý bốn (từ hồ sơ).\nĐề cần: nhân vật\n- Hỏi: Bạn viết về ai?\nVào bài: đoạn mở đầu\nTÀI LIỆU THAM KHẢO\n");
  for (const re of [/cần nguồn/, /Claude gợi/, /cần bạn kể/, /từ hồ sơ/, /Đề cần:/, /Hỏi:/, /Vào bài:/]) assert.match(out, re);
  assert.match(run("1. MỞ ĐẦU\nNgười viết cần nguồn lực. Em hỏi: vì sao?\nTÀI LIỆU THAM KHẢO\n"), /còn sót:\n  không thấy/);
});

test("trích dẫn: cùng họ khác tên, nhiều năm, không năm", () => {
  const out = run(`1. MỞ ĐẦU
Theo Nguyễn Văn An (2020), học sinh ngủ ít. Gắn bó quan trọng (Bowlby, 1969, 1973). Có nơi nói vậy (UNICEF, n.d.).
Nhiều người đồng ý (Lê & Phạm, 2018; Bộ Giáo dục và Đào tạo, 2018). Maslach và cộng sự (2001) cũng vậy. Trần Thị Bình (2019) thì khác. Đỗ Văn An (2017) cũng thế.
TÀI LIỆU THAM KHẢO
Bộ Giáo dục và Đào tạo. (2018). Chương trình phổ thông.
Bowlby, J. (1969). Attachment and loss. Basic Books.
Lê, V. A., & Phạm, T. B. (2018). Bài chung. Tạp chí Y, 12(3), 45–67.
Maslach, C., Schaufeli, W. B., & Leiter, M. P. (2001). Job burnout.
Nguyễn Thị Hoa (2020). Một bài khác. Tạp chí Tâm lý.
Trần, T. B. (2019). Bài đúng. https://doi.org/10.1/x
Đỗ, V. B. (2017). Bài khác nữa.
Zimet, G. (1988). Không ai trích.
`);
  const missing = line(out, /chưa khớp danh mục/);
  for (const re of [/Bowlby, 1973/, /UNICEF, n\.d\./]) assert.match(missing, re);
  for (const re of [/Nguyễn Văn An, 2020/, /Đỗ Văn An, 2017/]) assert.match(line(out, /Trùng họ/), re);
  for (const re of [/Lê/, /Bộ/, /Maslach/, /Trần/, /1969/]) assert.doesNotMatch(missing + line(out, /Trùng họ/), re);
  const unused = line(out, /chưa thấy trích/);
  assert.match(unused, /Zimet/); assert.match(unused, /Nguyễn Thị Hoa/);
  assert.doesNotMatch(unused, /Attachment|Bowlby|Maslach|Trần|Bộ/);
});
