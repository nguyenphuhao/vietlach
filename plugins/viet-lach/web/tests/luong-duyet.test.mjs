// Chạy trên bản build với thư mục dữ liệu tạm; không đụng tới tài liệu thật.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { docMau } from "./doc-mau.mjs";

const tmp = mkdtempSync(path.join(tmpdir(), "viet-lach-"));
const data = path.join(tmp, "data");
const rules = path.join(tmp, "rules.md");
const PORT = 3941;
const URL_ = `http://localhost:${PORT}`;
const plugin = path.resolve(import.meta.dirname, "../..");
let server;

const api = async (method, p, body, headers = { "Content-Type": "application/json" }) => {
  const r = await fetch(`${URL_}/api/${p}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
};
const cli = (args, input = "") =>
  spawnSync("node", [path.join(plugin, "scripts/viet-lach.mjs"), ...args], { input, encoding: "utf8", env: { ...process.env, VIET_LACH_URL: URL_, VIET_LACH_HOME: tmp } });
const change = (n, extra = {}) => ({ section: "Mở đầu", before: `cũ ${n}`, after: `mới ${n}`, reason: "thử", ...extra });

before(async () => {
  server = spawn("node_modules/.bin/next", ["start", "-H", "localhost", "-p", String(PORT)], {
    env: { ...process.env, VIET_LACH_HOME: tmp }, stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${URL_}/api/health`)).ok) return; } catch { /* chưa lên */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("server không lên");
});
after(() => { server?.kill(); rmSync(tmp, { recursive: true, force: true }); });

test("tạo bài và từ chối dữ liệu sai", async () => {
  assert.equal((await api("POST", "essays", { id: "thu", title: "Bài thử", subject: "Môn thử" })).status, 201);
  assert.equal((await api("POST", "essays", { id: "thu", title: "x", subject: "y" })).status, 409);
  assert.equal((await api("POST", "essays", { id: "../x", title: "x", subject: "y" })).status, 400);
  assert.equal((await api("PATCH", "essays/thu", { docId: "https://docs.google.com/x" })).status, 400);
  assert.equal((await api("PATCH", "essays/thu", { step: 4 })).json.step, 4);
  assert.equal((await api("GET", "essays/khong-co")).status, 404);
});

test("chỉ thay đổi đã duyệt mới áp dụng được", async () => {
  const c = (await api("POST", "essays/thu/changes", change(1))).json;
  const p = `essays/thu/changes/${c.id}`;
  assert.equal(c.status, "pending");
  assert.equal((await api("PATCH", p, { status: "applied" })).status, 409);
  assert.equal((await api("PATCH", p, { status: "approved" })).status, 400, "thiếu decidedVia");
  assert.equal((await api("PATCH", p, { status: "approved", decidedVia: "chat" })).status, 400, "duyệt qua chat phải có lời gốc");
  assert.equal((await api("PATCH", p, { status: "approved", decidedVia: "web", after: "lén đổi" })).status, 400);
  assert.equal((await api("PATCH", p, { status: "approved", decidedVia: "web" })).json.status, "approved");
  assert.ok((await api("PATCH", p, { status: "applied" })).json.appliedAt);
  assert.equal((await api("PATCH", p, { status: "pending" })).status, 409, "đã áp dụng thì không quay lại");
});

test("bản sửa lại phải trỏ tới mục đang cần sửa", async () => {
  const c = (await api("POST", "essays/thu/changes", change(2))).json;
  assert.equal((await api("POST", "essays/thu/changes", change(3, { revisionOf: c.id }))).status, 400);
  assert.equal((await api("PATCH", `essays/thu/changes/${c.id}`, { status: "needs_revision", decidedVia: "web" })).status, 400);
  await api("PATCH", `essays/thu/changes/${c.id}`, { status: "needs_revision", decidedVia: "web", note: "ngắn hơn" });
  assert.equal((await api("POST", "essays/thu/changes", change(3, { revisionOf: c.id }))).status, 201);
});

test("không trỏ tới nguồn không có", async () => {
  assert.equal((await api("POST", "essays/thu/changes", change(4, { sourceIds: ["ng-99"] }))).status, 400);
});

test("kết quả kiểm bị xoá khi nội dung đổi, cảnh báo do máy chủ tính", async () => {
  const at = new Date().toISOString();
  const s = (await api("POST", "essays/thu/sources", { authors: "Lee", year: "2020", title: "T", primary: true })).json;
  const p = `essays/thu/sources/${s.id}`;
  await api("PATCH", p, { lookup: { status: "khop", retracted: "khong", doi: "", note: "", checkedAt: at } });
  assert.equal((await api("PATCH", p, { fullTextRead: true })).json.lookup.status, "khop");
  assert.equal((await api("PATCH", p, { title: "T khác" })).json.lookup, null);

  const ok = { result: "dat" };
  const e = (await api("POST", "essays/thu/evidence", { sourceId: s.id, claimInEssay: "A gây ra B", quote: "A was associated with B", checks: { concept: ok, population: ok, direction: ok, primary: ok } })).json;
  assert.match(e.warnings.join(), /nhân quả/);
  await api("PATCH", `essays/thu/evidence/${e.id}`, { quoteCheck: { status: "khop", page: 2, note: "", checkedAt: at } });
  const fixed = (await api("PATCH", `essays/thu/evidence/${e.id}`, { claimInEssay: "A có liên quan đến B" })).json;
  assert.deepEqual([fixed.warnings, fixed.quoteCheck.status], [[], "khop"]);
  assert.equal((await api("PATCH", `essays/thu/evidence/${e.id}`, { quote: "khác" })).json.quoteCheck, null);

  const c = await api("POST", "essays/thu/changes", change(9, { warnings: ["tự khai"] }));
  assert.equal(c.status, 400, "không tự khai cảnh báo được");
});

test("bản lập luận: ghi, đọc lại, và Bước 0 in ra", async () => {
  assert.equal((await api("GET", "essays/thu/argument")).json.content, "");
  assert.equal(cli(["put-lap-luan", "thu"], "# Bản lập luận\n**Luận điểm:** thử\n").status, 0);
  assert.match((await api("GET", "essays/thu/argument")).json.content, /Luận điểm:\*\* thử/);
  assert.match(cli(["buoc-0"]).stdout, /===== Bản lập luận =====\n# Bản lập luận/);
  assert.equal((await api("PUT", "essays/thu/argument", { content: " " })).status, 400);
});

test("dàn bài: khung trước, câu trả lời vào đúng mục, rồi gắn nguồn từng ý", async () => {
  await api("POST", "essays", { id: "dan", title: "Bài có dàn", subject: "Môn" });
  const ask = (b) => api("POST", "essays/dan/answer", b);
  assert.equal((await ask({ question: "Vì sao?", answer: "vì thế" })).status, 404, "chưa có dàn bài");
  const khung = { format: "Times New Roman 13", sections: [{ id: "bia", title: "Bìa", level: 0 }, { id: "tinh-huong", title: "1. Giới thiệu tình huống", need: "Đề, mục 1" }, { id: "phan-tich", title: "3. Phân tích" }] };
  assert.equal(cli(["put-dan-bai", "dan"], JSON.stringify(khung)).status, 0);

  let r = await ask({ question: "Chuyện gì xảy ra?", answer: "bé khóc", add: [{ section: "tinh-huong", text: "Bé khóc khi bị từ chối" }], next: { question: "Ba làm gì?", sectionId: "phan-tich" } });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  const next = r.json.nextQuestionId;
  r = await ask({ questionId: next, answer: "ba ôm", add: [{ section: "phan-tich", text: "Ba ôm chờ bé nguôi", source: "can" }, { section: "tinh-huong", text: "Bé khóc khi bị từ chối" }] });
  let plan = (await api("GET", "essays/dan/outline")).json;
  assert.deepEqual(plan.sections.map((s) => s.items.length), [0, 1, 1], "không ghi trùng ý");
  const qs = (await api("GET", "essays/dan/questions")).json;
  assert.deepEqual(qs.map((q) => [q.status, q.answer]), [["answered", "bé khóc"], ["answered", "ba ôm"]]);
  assert.equal((await ask({ question: "x", answer: "y", add: [{ section: "khong-co", text: "z" }] })).status, 400);
  assert.equal((await api("GET", "essays/dan/questions")).json.length, 2, "lỗi thì không ghi nửa chừng");

  // Dựng lại dàn bài không được làm mất ý người viết đã nói
  assert.equal((await api("PUT", "essays/dan/outline", khung)).status, 409);
  assert.equal((await api("PATCH", "essays/dan/outline/tinh-huong", { items: [] })).status, 409);
  const at = plan.sections[1].items[0].addedAt;
  await api("PATCH", "essays/dan/outline/tinh-huong", { done: true });
  plan = (await api("GET", "essays/dan/outline")).json;
  assert.deepEqual([plan.sections[1].done, plan.sections[1].need, plan.sections[1].items[0].addedAt], [true, "Đề, mục 1", at]);

  const s = (await api("POST", "essays/dan/sources", { authors: "Bowlby", year: "1969", title: "Attachment", primary: true })).json;
  const y = { section: "phan-tich", text: "Ba ôm chờ bé nguôi" };
  assert.equal((await api("PATCH", "essays/dan/item", { ...y, source: "co" })).status, 400, "có nguồn thì phải nói nguồn nào");
  r = await api("PATCH", "essays/dan/item", { ...y, source: "co", sourceIds: [s.id] });
  assert.deepEqual([r.json.item.source, r.json.stillNeedSource], ["co", []]);
  await api("POST", "essays/thu/activate", {});
});

test("công cụ MCP ghi: ghi được, báo lỗi rõ, không giả làm nút Duyệt", async () => {
  const call = (id, args) => ({ jsonrpc: "2.0", id, method: "tools/call", params: { name: "ghi", arguments: args } });
  const c = (await api("POST", "essays/dan/changes", change(20))).json;
  const lines = [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    call(3, { lenh: "tra-loi", dich: "dan", du_lieu: { question: "Hỏi 'nháy' và ${HOME}?", answer: "đáp \"nháy\"", add: [{ section: "phan-tich", text: "Ý qua MCP" }] } }),
    call(4, { lenh: "patch", dich: `essays/dan/changes/${c.id}`, du_lieu: { status: "approved", decidedVia: "web" } }),
    call(5, { lenh: "put-state", dich: "dan", van_ban: "# trạng thái" }),
    call(6, { lenh: "stop", dich: "dan" }),
    call(7, { lenh: "tra-loi", dich: "dan", du_lieu: { question: "x", answer: "y", add: [{ section: "sai", text: "z" }] } }),
  ];
  const out = spawnSync("node", [path.join(plugin, "scripts/mcp.mjs")], { input: lines.map((l) => JSON.stringify(l)).join("\n") + "\n", encoding: "utf8", env: { ...process.env, VIET_LACH_URL: URL_, VIET_LACH_HOME: tmp } });
  const r = Object.fromEntries(out.stdout.trim().split("\n").map((l) => JSON.parse(l)).map((x) => [x.id, x.result]));
  assert.equal(r[2].tools[0].name, "ghi");
  assert.deepEqual([3, 4, 5, 6, 7].map((i) => r[i].isError), [false, true, false, true, true], out.stdout);
  assert.match(r[7].content[0].text, /Không có mục "sai"/);
  assert.equal((await api("GET", "essays/dan/questions")).json.at(-1).question, "Hỏi 'nháy' và ${HOME}?");
  assert.equal((await api("GET", "essays/dan/changes")).json.at(-1).status, "pending");
});

test("ghi cùng lúc không mất dữ liệu", async () => {
  const n = (await api("GET", "essays/thu/questions")).json.length;
  await Promise.all(Array.from({ length: 40 }, (_, i) => api("POST", "essays/thu/questions", { question: `câu ${i}` })));
  const qs = (await api("GET", "essays/thu/questions")).json;
  assert.equal(qs.length, n + 40);
  assert.equal(new Set(qs.map((q) => q.id)).size, qs.length);
  assert.deepEqual(readdirSync(path.join(data, "thu")).filter((f) => f.endsWith(".tmp")), []);
});

test("file hỏng thì báo lỗi, không ghi đè", async () => {
  const f = path.join(data, "thu/sources.json");
  writeFileSync(f, "{hỏng");
  const src = { authors: "A", year: "2020", title: "T", primary: true };
  assert.equal((await api("POST", "essays/thu/sources", src)).status, 500);
  assert.equal(readFileSync(f, "utf8"), "{hỏng");
  rmSync(f);
});

test("trang web lạ không gọi được API", async () => {
  const body = { question: "x" };
  assert.equal((await api("POST", "essays/thu/questions", body, { "Content-Type": "text/plain" })).status, 403);
  assert.equal((await api("POST", "essays/thu/questions", body, { "Content-Type": "application/json", Origin: "https://evil.example" })).status, 403);
  const status = await new Promise((ok, no) =>
    request({ host: "localhost", port: PORT, path: "/api/essays", headers: { Host: "evil.example" } }, (r) => { r.resume(); ok(r.statusCode); }).on("error", no).end());
  assert.equal(status, 403);
});

test("viet-lach.mjs đọc được quyết định và ghi state.md", async () => {
  const c = (await api("POST", "essays/thu/changes", change(5))).json;
  await api("PATCH", `essays/thu/changes/${c.id}`, { status: "approved", decidedVia: "web" });
  assert.equal(cli(["put-state", "thu"], "- Bước 4, dấu $HOME và \"nháy\"\n").status, 0);
  const out = cli(["buoc-0"]);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, new RegExp(`CHƯA CÓ ĐỀ XUẤT trong Doc: .*${c.id}`));
  assert.match(out.stdout, /dấu \$HOME và "nháy"/);
  const bad = cli(["patch", `essays/thu/changes/${c.id}`], '{"status":"rejected","decidedVia":"web"}');
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /Đã duyệt/);
});

test("đồng bộ Google Doc: gắn đề xuất và đối chiếu quyết định hai chiều", async () => {
  await api("POST", "essays", { id: "doc", title: "Bài có Doc", subject: "Môn", docId: "DOC1" });
  const add = async (b, a) => (await api("POST", "essays/doc/changes", { section: "1", before: b, after: a, reason: "thử" })).json.id;
  const [web, docs, bac, cho] = [await add("một", "hai"), await add("ba", "bốn"), await add("năm", "sáu"), await add("", "câu thêm")];
  const get = async (id) => (await api("GET", "essays/doc/changes")).json.find((c) => c.id === id);
  const thay = (id, b, a) => [{ ins: id, t: a }, { del: id, t: b }];
  const p = [{ h: "Mở đầu" }, ["x ", ...thay("s1", "một", "hai"), " y ", ...thay("s2", "ba", "bốn")], [...thay("s3", "năm", "sáu"), { ins: "s4", t: " câu thêm" }]];

  // Lần đầu: bốn đề xuất còn mở, website tự gắn
  let r = await api("PUT", "essays/doc/document", docMau("DOC1", p));
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(await Promise.all([web, docs, bac, cho].map(async (x) => (await get(x)).suggestionId)), ["s1", "s2", "s3", "s4"]);

  const saved = JSON.parse(readFileSync(path.join(data, "doc/document.json"), "utf8"));
  assert.deepEqual(saved.blocks[1].runs.slice(1, 3).map((r) => r.t), ["một", "hai"], "chữ cũ trước, chữ mới sau");

  // Quyết định trên website thành việc cần làm trong Doc; không tự đánh dấu đã áp dụng được
  await api("PATCH", `essays/doc/changes/${web}`, { status: "approved", decidedVia: "web" });
  await api("PATCH", `essays/doc/changes/${bac}`, { status: "rejected", decidedVia: "web" });
  assert.equal((await api("PATCH", `essays/doc/changes/${web}`, { status: "applied" })).status, 409);
  const w = (await api("GET", "essays/doc/document")).json.work;
  assert.deepEqual([w.accept, w.reject], [[{ change: web, suggestionId: "s1" }], [{ change: bac, suggestionId: "s3" }]]);

  // Claude làm xong s1, s3; người viết tự chấp nhận s2 trong Docs
  r = await api("PUT", "essays/doc/document", docMau("DOC1", [{ h: "Mở đầu" }, ["x hai y bốn"], ["năm", { ins: "s4", t: " câu thêm" }]], [["s1", "ACCEPTED"], ["s2", "ACCEPTED"], ["s3", "REJECTED"], ["s4", "OPEN"]]));
  assert.deepEqual([(await get(web)).status, (await get(web)).decidedVia], ["applied", "web"]);
  assert.deepEqual([(await get(docs)).status, (await get(docs)).decidedVia], ["applied", "docs"]);
  assert.equal((await get(bac)).status, "rejected");
  assert.equal((await get(cho)).status, "pending");
  assert.deepEqual([r.json.work.accept, r.json.work.reject], [[], []]);
  assert.equal((await api("PATCH", `essays/doc/changes/${bac}`, { status: "pending" })).status, 409, "đề xuất đã đóng thì không hoàn tác");

  // Người viết xoá đề xuất s4 khỏi Doc: báo để hỏi, không đoán
  r = await api("PUT", "essays/doc/document", docMau("DOC1", [["x hai y bốn"]], [["s1", "ACCEPTED"]]));
  assert.deepEqual(r.json.work.lost, [cho]);
});

test("đồng bộ Google Doc: duyệt trong Docs trước lần đồng bộ đầu, và dữ liệu sai", async () => {
  const c = (await api("POST", "essays/doc/changes", { section: "1", before: "cũ", after: "mới", reason: "thử" })).json.id;
  const dong = docMau("DOC1", [["mới"]], [["s9", "ACCEPTED", "Replace: “cũ” with “mới”"]]);
  // Kết quả công cụ MCP bọc trong khối chữ, như file Claude Code lưu ra
  const out = cli(["dong-bo-doc", "doc"], JSON.stringify([{ type: "text", text: JSON.stringify({ content: dong }) }]));
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, new RegExp(`${c} -> applied \\(duyệt qua docs\\)`));
  const raw = JSON.stringify({ content: dong });
  for (const form of [raw, JSON.stringify(raw), `Kết quả:\n${raw}\n(hết)`]) assert.equal(cli(["dong-bo-doc", "doc"], form).status, 0, form.slice(0, 40));
  assert.equal((await api("PUT", "essays/doc/document", { ...dong, documentId: "KHAC" })).status, 400);
  assert.equal((await api("PUT", "essays/doc/document", { ...dong, suggestionsViewMode: "PREVIEW_WITHOUT_SUGGESTIONS" })).status, 400);
  assert.notEqual(cli(["dong-bo-doc", "doc"], '{"documentId":"DOC1","ta').status, 0, "file bị cắt");
});

test("sửa quy tắc trên web: lưu ở thư mục người dùng, hook đọc bản đó", async () => {
  assert.match((await api("GET", "rules")).json.content, /Không phỏng đoán/, "chưa sửa thì dùng bản gốc của plugin");
  await api("PUT", "rules", { content: "# Mới" });
  assert.equal(readFileSync(rules, "utf8"), "# Mới\n");
  assert.doesNotMatch(readFileSync(path.join(plugin, "rules.md"), "utf8"), /# Mới/);
  assert.equal((await api("PUT", "rules", { content: "  " })).status, 400);
});

test("hook chỉ nạp lại cho phiên đã dùng viet-lach, và không vượt 10.000 ký tự", async () => {
  await api("POST", "essays/thu/activate", {});
  const transcript = path.join(tmp, "t.jsonl");
  const run = () => spawnSync("node", [path.join(plugin, "hooks/nap-lai.mjs")], {
    input: JSON.stringify({ source: "compact", transcript_path: transcript }), encoding: "utf8", env: { ...process.env, VIET_LACH_HOME: tmp },
  }).stdout;
  writeFileSync(transcript, '{"text":"có nhắc viet-lach:tieu-luan trong danh sách skill"}\n');
  assert.equal(run(), "");
  writeFileSync(transcript, '{"input":{"skill":"viet-lach:tieu-luan"}}\n');
  assert.match(run(), /# Mới[\s\S]*Bước 4/);
  writeFileSync(path.join(data, "thu/state.md"), "dài ".repeat(5000));
  const long = run();
  assert.ok(long.length < 10_000, String(long.length));
  assert.match(long, /BỊ CẮT/);
});
