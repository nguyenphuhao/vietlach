import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const plugin = path.resolve(import.meta.dirname, "..");
const tmp = mkdtempSync(path.join(tmpdir(), "viet-lach-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
const env = { ...process.env, VIET_LACH_HOME: tmp };
const cli = (...args) => spawnSync(process.execPath, [path.join(plugin, "scripts/viet-lach.mjs"), ...args], { encoding: "utf8", env });
const doc = "https://claude.ai/artifact/abc";

test("sổ link: thêm, sửa từng trường, bài vừa ghi thành bài đang làm", () => {
  assert.match(cli("buoc-0").stdout, /# Quy tắc[^]*CHƯA CÓ BÀI NÀO/);
  assert.equal(cli("bai", "bai-mot", "--ten", "Bài một", "--han", "2027-01-02").status, 0);
  assert.match(cli("buoc-0").stdout, /CHƯA CÓ CLAUDE DOC/);
  assert.deepEqual(JSON.parse(cli("bai", "bai-mot", "--doc", doc, "--buoc", "2").stdout), { id: "bai-mot", ten: "Bài một", han: "2027-01-02", doc, buoc: "2" });
  for (const bad of [["../x"], ["a", "--doc", "https://docs.google.com/x"], ["a", "--han", "2/1"], ["a", "--buoc", "9"], ["a", "--la", "x"]]) assert.notEqual(cli("bai", ...bad).status, 0, bad.join(" "));
  mkdirSync(path.join(tmp, "data/bai-cu"), { recursive: true });
  assert.match(cli("buoc-0").stdout, /BÀI TỪ BẢN CŨ[^\n]*bai-cu/);
});

test("so-cau báo khi sửa làm đổi nghĩa, và không hứa là đúng", () => {
  assert.match(cli("so-cau", "--truoc", "Thiếu ngủ có thể làm giảm tập trung.", "--sau", "Thiếu ngủ làm giảm tập trung.").stdout, /Mất từ dè dặt/);
  assert.match(cli("so-cau", "--truoc", "đoạn thừa", "--sau", "").stdout, /Chưa phải là đúng/);
  assert.notEqual(cli("so-cau", "--truoc", "x").status, 0);
});

test("hook chỉ nạp lại cho phiên đã dùng viet-lach, và không vượt 10.000 ký tự", () => {
  const transcript = path.join(tmp, "t.jsonl");
  const run = () => spawnSync(process.execPath, [path.join(plugin, "hooks/nap-lai.mjs")], { input: JSON.stringify({ source: "compact", transcript_path: transcript }), encoding: "utf8", env }).stdout;
  writeFileSync(transcript, '{"text":"có nhắc viet-lach:tieu-luan trong danh sách skill"}\n');
  assert.equal(run(), "");
  writeFileSync(transcript, '{"input":{"skill":"viet-lach:tieu-luan"}}\n');
  assert.match(run(), /Quy tắc làm tiểu luận[^]*claude\.ai\/artifact\/abc/);
  writeFileSync(path.join(tmp, "rules.md"), "dài ".repeat(5000));
  assert.ok(run().length < 10_000);
  assert.match(run(), /BỊ CẮT/);
});
