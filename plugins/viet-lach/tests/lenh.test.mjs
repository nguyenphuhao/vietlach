import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const plugin = path.resolve(import.meta.dirname, "..");
const tmp = mkdtempSync(path.join(tmpdir(), "viet-lach-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
const manifest = (version) => `data:application/json,${encodeURIComponent(JSON.stringify({ version }))}`;
const env = { ...process.env, VIET_LACH_HOME: tmp, VIET_LACH_BAN_MOI: manifest("0.0.1") };
const cli = (...args) => spawnSync(process.execPath, [path.join(plugin, "scripts/viet-lach.mjs"), ...args], { encoding: "utf8", env });
const doc = "https://claude.ai/artifact/abc";

test("sổ link: thêm, sửa từng trường, bài vừa ghi thành bài đang làm", () => {
  assert.match(cli("buoc-0").stdout, /# Quy tắc[^]*CHƯA CÓ BÀI NÀO[^]*CHƯA CÀI Pillow/);
  assert.equal(cli("bai", "bai-mot", "--ten", "Bài một", "--han", "2027-01-02").status, 0);
  assert.match(cli("buoc-0").stdout, /CHƯA CÓ CLAUDE DOC[^]*CHƯA CÓ NGÀNH/);
  assert.equal(JSON.parse(cli("bai", "bai-hai", "--ten", "Bài hai", "--nganh", "Luật").stdout.split("\nThư mục")[0]).nganh, "Luật");
  assert.doesNotMatch(cli("buoc-0").stdout, /CHƯA CÓ NGÀNH/);
  assert.match(cli("buoc-0").stdout, /CHƯA XIN QUYỀN/);
  assert.notEqual(cli("bai", "bai-hai", "--quyen", "doc,xoa").status, 0);
  assert.equal(cli("bai", "bai-hai", "--quyen", "").status, 0);
  assert.doesNotMatch(cli("buoc-0").stdout, /CHƯA XIN QUYỀN/);
  assert.match(cli("bai", "bai-hai", "--quyen", "doc,tai").stdout, /"quyen": "doc,tai"/);
  assert.match(cli("buoc-0").stdout, /CHƯA CHỌN CÁCH LÀM/);
  assert.notEqual(cli("bai", "bai-hai", "--cach", "la").status, 0);
  assert.equal(cli("bai", "bai-hai", "--cach", "tu-dong").status, 0);
  assert.match(cli("buoc-0").stdout, /Cách làm đã chọn: AI tự đóng nhiều vai/);
  const saved = cli("bai", "bai-mot", "--doc", doc, "--buoc", "2").stdout;
  assert.deepEqual(JSON.parse(saved.slice(0, saved.lastIndexOf("}") + 1)), { id: "bai-mot", ten: "Bài một", han: "2027-01-02", doc, buoc: "2" });
  const folder = path.join(tmp, "bai/bai-mot");
  for (const d of ["de", "nguon", "bang-chung", "bai-nop"]) assert.ok(existsSync(path.join(folder, d)), d);
  writeFileSync(path.join(folder, "nguon/A - 2020.pdf"), "x");
  assert.equal(cli("bai", "bai-mot", "--drive", "abc", "--sources", "def").status, 0);
  assert.equal(readFileSync(path.join(folder, "nguon/A - 2020.pdf"), "utf8"), "x");
  assert.match(cli("buoc-0").stdout, /PDF nguồn: A - 2020\.pdf/);
  for (const bad of [["../x"], ["a", "--doc", "https://docs.google.com/x"], ["a", "--han", "2/1"], ["a", "--buoc", "9"], ["a", "--la", "x"]]) assert.notEqual(cli("bai", ...bad).status, 0, bad.join(" "));
  mkdirSync(path.join(tmp, "data/bai-cu"), { recursive: true });
  assert.match(cli("buoc-0").stdout, /BÀI TỪ BẢN CŨ[^\n]*bai-cu/);
});

test("Bước 0 nói còn mấy ngày tới hạn nộp", () => {
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-"); };
  const at = (n) => { assert.equal(cli("bai", "bai-han", "--ten", "Bài hạn", "--han", day(n)).status, 0); return cli("buoc-0").stdout; };
  assert.match(at(0), /HẠN NỘP: HÔM NAY[^\n]*SÁT HẠN/);
  assert.match(at(3), /còn 3 ngày[^\n]*SÁT HẠN/);
  assert.doesNotMatch(at(4), /SÁT HẠN/);
  assert.match(at(-2), /ĐÃ QUA HẠN NỘP 2 ngày/);
  const now = new Date();
  if (now.getHours() || now.getMinutes()) {
    cli("bai", "bai-han", "--han", `${day(0)} 00:00`);
    assert.match(cli("buoc-0").stdout, /ĐÃ QUA HẠN NỘP \(/);
  }
  cli("bai", "bai-han", "--han", `${day(1)} 23:59`);
  assert.match(cli("buoc-0").stdout, /còn 1 ngày \([\d-]+ 23:59\)/);
  for (const bad of ["2027-01-02 25:00", "2027-01-02 9:00", "2027-01-02x"]) assert.notEqual(cli("bai", "bai-han", "--han", bad).status, 0, bad);
  rmSync(path.join(tmp, "bai/bai-han.json"));
});

test("so-cau báo khi sửa làm đổi nghĩa, và không hứa là đúng", () => {
  assert.match(cli("so-cau", "--truoc", "Thiếu ngủ có thể làm giảm tập trung.", "--sau", "Thiếu ngủ làm giảm tập trung.").stdout, /Mất từ dè dặt/);
  assert.match(cli("so-cau", "--truoc", "đoạn thừa", "--sau", "").stdout, /Chưa phải là đúng/);
  assert.notEqual(cli("so-cau", "--truoc", "x").status, 0);
});

test("hook luôn nạp lại cho phiên đã đụng tới viet-lach, đúng bài, và không vượt 10.000 ký tự", () => {
  const transcript = path.join(tmp, "t.jsonl");
  const run = () => spawnSync(process.execPath, [path.join(plugin, "hooks/nap-lai.mjs")], { input: JSON.stringify({ source: "compact", transcript_path: transcript }), encoding: "utf8", env }).stdout;
  writeFileSync(transcript, '{"text":"có nhắc viet-lach:tieu-luan trong danh sách skill"}\n');
  assert.equal(run(), "");
  // gọi skill mà chưa thấy link Doc: vẫn nạp quy tắc, nhưng không đoán bài
  writeFileSync(transcript, '{"input":{"skill":"viet-lach:tieu-luan"}}\n');
  assert.match(run(), /Quy tắc làm tiểu luận[^]*Chưa rõ phiên này làm bài nào[^]*bai-mot/);
  // chỉ chạy lệnh, hoặc chỉ có link Doc, cũng là đang dùng
  writeFileSync(transcript, '{"command":"node scripts/viet-lach.mjs kiem-nguon"}\n');
  assert.match(run(), /Quy tắc làm tiểu luận/);
  // hai bài: lấy bài có link xuất hiện sau cùng trong phiên, không phải bài vừa ghi trên máy
  cli("bai", "bai-hook", "--ten", "Bài hook", "--doc", "https://claude.ai/artifact/XyZ9hook");
  writeFileSync(transcript, '{"text":"https://claude.ai/artifact/XyZ9hook"}\n{"text":"xem https://claude.ai/artifact/abc"}\n{"text":"tiếp"}\n');
  assert.match(run(), /Quy tắc làm tiểu luận[^]*"id":"bai-mot"/);
  assert.doesNotMatch(run(), /bai-hook/);
  rmSync(path.join(tmp, "bai/bai-hook.json"));
  writeFileSync(path.join(tmp, "rules.md"), "dài ".repeat(5000));
  assert.ok(run().length < 10_000);
  assert.match(run(), /BỊ CẮT/);
});

test("sổ link: ID gõ nhầm không tạo bài mới, file hỏng không bị ghi đè, ngày phải có thật", () => {
  const bai = path.join(tmp, "bai");
  const typo = cli("bai", "bai-mott", "--buoc", "3");
  assert.notEqual(typo.status, 0); assert.match(typo.stderr, /bai-mot/); assert.ok(!existsSync(path.join(bai, "bai-mott.json")));
  assert.notEqual(cli("bai", "bai-mot", "--han", "2026-02-30").status, 0);
  writeFileSync(path.join(bai, "bai-hong.json"), "{hỏng");
  assert.match(cli("buoc-0").stdout, /FILE HỎNG[^\n]*bai-hong\.json/);
  assert.notEqual(cli("bai", "bai-hong", "--ten", "x").status, 0);
  assert.equal(readFileSync(path.join(bai, "bai-hong.json"), "utf8"), "{hỏng");
  rmSync(path.join(bai, "bai-hong.json"));
});

test("Bước 0 báo khi có bản mới; bản cũ hơn hay mất mạng thì im lặng", () => {
  const run = (url) => spawnSync(process.execPath, [path.join(plugin, "scripts/viet-lach.mjs"), "buoc-0"], { encoding: "utf8", env: { ...env, VIET_LACH_BAN_MOI: url } });
  assert.match(run(manifest("99.10.0")).stdout, /CÓ BẢN MỚI 99\.10\.0/);
  for (const url of [manifest("0.9.9"), manifest("lệnh lạ"), "http://127.0.0.1:1/x", ""]) {
    const r = run(url);
    assert.equal(r.status, 0); assert.doesNotMatch(r.stdout, /CÓ BẢN MỚI/);
  }
});
