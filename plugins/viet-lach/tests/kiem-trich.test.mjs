import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";

// Thay pdftotext bằng chữ cho sẵn, để kiểm phần so câu mà không cần file PDF.
const dir = path.resolve(import.meta.dirname, "../scripts");
const check = (pages, quote) => {
  const py = `import sys,json;sys.path.insert(0,${JSON.stringify(dir)});import kiem_trich as k
class R: stdout=json.loads(sys.argv[1]).encode()
k.subprocess.run=lambda *a,**b:R
print(json.dumps(k.check("x",sys.argv[2])))`;
  const r = spawnSync("python3", ["-c", py, JSON.stringify(pages.map((p) => p + "\f").join("")), quote], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
const pad = "một hai ba bốn năm sáu bảy tám chín mười mười một mười hai mười ba mười bốn mười lăm ";

test("khớp qua xuống dòng, ngắt từ, gạch nối thật, dấu nháy và phần lược bỏ", () => {
  const p = [pad, `${pad} We found that aca-\ndemic burnout in English-\nto-German classes was “asso-\nciated” with parental expectations. ${pad} Results were small.`];
  assert.deepEqual(check(p, 'academic burnout in English-to-German classes was "associated" with parental expectations'), { status: "khop", page: 2, note: "" });
  assert.equal(check(p, "We found that academic burnout ... Results were small").status, "khop");
  assert.equal(check(p, "Results were small ... We found that academic burnout").status, "khong_thay", "sai thứ tự");
});
test("sai một chữ thì chỉ ra chỗ sai; trang quét thì chưa rõ", () => {
  const r = check([`${pad} parental expectations were related to school burnout`], "parental expectations were related to severe burnout");
  assert.equal(r.status, "khong_thay"); assert.match(r.note, /were related to.*trang PDF 1/);
  assert.equal(check(["", ""], "parental expectations were related to burnout").status, "chua_ro");
  assert.equal(check([pad], "quá ngắn").status, "chua_ro");
});

test("dấu âm, dấu so sánh, dấu thập phân khác bản gốc thì không được coi là nguyên văn", () => {
  const p = [`${pad} The correlation between expectation and anxiety was r = -0.30, p > .05, in 1.5 percent of cases from 2019-2020 cohorts.`];
  assert.equal(check(p, "expectation and anxiety was r = −0.30, p > .05, in 1.5 percent of cases from 2019–2020 cohorts").status, "khop");
  for (const bad of ["expectation and anxiety was r = 0.30, p > .05", "expectation and anxiety was r = -0.30, p < .05", "0.30, p > .05, in 1.5 percent", ".05, in 15 percent of cases"]) {
    const r = check(p, bad);
    assert.equal(r.status, "khac_dau", bad); assert.match(r.note, /bản gốc/);
  }
});
test("phần lược bỏ: nói rõ đã lược gì, không ghép các đoạn ở xa nhau", () => {
  const p = [`${pad} Academic stress was not a direct cause of burnout.`, pad.repeat(5), `${pad} It predicts severe depression only in clinical groups.`];
  const r = check(p, "Academic stress was ... a direct cause of burnout");
  assert.deepEqual([r.status, r.luoc], ["khop", ["not"]]); assert.match(r.note, /đổi nghĩa.*not/);
  assert.equal(check(p, "Academic stress was ... predicts severe depression").status, "chua_ro");
  assert.match(check(p, "Academic ... direct ... cause ... of burnout").note, /ít nhất 3 từ/);
});
