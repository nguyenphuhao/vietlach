#!/usr/bin/env node
// Cầu nối giữa skill và website duyệt bài. Không cần cài gói nào.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { data, home, plugin, python, rulesFile, web } from "./duong-dan.mjs";
import { traNguon } from "./tra-nguon.mjs";

const pidFile = path.join(home, "web.pid");
const base = process.env.VIET_LACH_URL || "http://localhost:3939";

const HELP = `Cách dùng: node viet-lach.mjs <lệnh>
  cai-dat                    cài website và Python venv (cần pnpm, python3)
  start | stop               bật / tắt website
  buoc-0                     in quy tắc, trạng thái bài, quyết định duyệt, câu hỏi mở
  get    <đường dẫn>         đọc, vd: get essays/<id>/changes?status=approved
  post   <đường dẫn>         thêm; JSON đọc từ stdin
  patch  <đường dẫn>         sửa; JSON đọc từ stdin
  put-state <id>             ghi state.md; nội dung Markdown đọc từ stdin
  put-dan-bai <id>           ghi cả dàn bài; JSON đọc từ stdin
  tra-loi <id>               ghi một câu trả lời vào dàn bài; JSON đọc từ stdin
  gan-nguon <id>             đổi trạng thái nguồn của một ý; JSON đọc từ stdin
  put-lap-luan <id>          ghi bản lập luận; nội dung Markdown đọc từ stdin
  dong-bo-doc <id> [file]    nạp kết quả đọc Google Doc (từ file, hoặc stdin)
  kiem-nguon <id> [ng-1 …]   tra nguồn có thật, có bị rút không (mặc định: nguồn chưa tra xong)
  kiem-trich <id> <bc-1> <file.pdf>   kiểm câu gốc có đúng nguyên văn trong PDF
  bang-chung    <tham số>    ảnh trang PDF có tô màu (--help để xem tham số)
  kiem-tra-nop  <tham số>    kiểm tra bản PDF trước khi nộp (--help để xem tham số)
Tài liệu của người dùng: ${home}`;

const die = (m) => { console.error(m); process.exit(1); };

async function api(method, p, body) {
  let res;
  try {
    res = await fetch(`${base}/api/${p}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    die(`Website chưa chạy ở ${base}. Chạy lệnh "start" trước.`);
  }
  const json = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok) die(`Lỗi ${res.status}: ${json.error}`);
  return json;
}

async function alive() {
  try {
    const r = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(5000) });
    const j = await r.json();
    return j.app === "viet-lach-web" ? j : null;
  } catch { return null; }
}

async function start() {
  const running = await alive();
  if (running?.webDir === web && running.dataDir === data) return;
  if (!existsSync(path.join(web, "node_modules"))) die(`CHƯA CÀI website cho phiên bản plugin này. Dùng skill viet-lach:cai-dat.`);
  if (running) await stop(); // bản cũ còn chạy sau khi plugin cập nhật
  mkdirSync(data, { recursive: true });
  const logFile = path.join(home, "web.log");
  const log = openSync(logFile, "a");
  const child = spawn("pnpm", ["dev"], { cwd: web, detached: true, stdio: ["ignore", log, log], env: { ...process.env, VIET_LACH_HOME: home } });
  child.on("error", () => die("Không chạy được pnpm. Dùng skill viet-lach:cai-dat."));
  child.unref();
  writeFileSync(pidFile, String(child.pid));
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (await alive()) return;
  }
  die(`Website không lên sau 60 giây. Xem log: ${logFile}`);
}

async function stop() {
  if (!(await alive())) return;
  const pid = existsSync(pidFile) ? Number(readFileSync(pidFile, "utf8")) : 0;
  try { process.kill(-pid || NaN, "SIGTERM"); } catch { die(`Website ở ${base} không do lệnh start bật. Tắt nó ở nơi đã bật rồi thử lại.`); }
  for (let i = 0; i < 20 && (await alive()); i++) await new Promise((r) => setTimeout(r, 250));
  if (await alive()) die("Không tắt được website.");
  rmSync(pidFile, { force: true });
}

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (r.error) die(`Không chạy được ${cmd}: ${r.error.message}`);
  if (r.status) process.exit(r.status);
};
function install() {
  mkdirSync(data, { recursive: true });
  run("pnpm", ["install", "--frozen-lockfile"], { cwd: web });
  if (!existsSync(python)) run("python3", ["-m", "venv", path.join(home, ".venv")]);
  run(python, ["-m", "pip", "install", "--quiet", "pillow"]);
  console.log(`Đã cài. Tài liệu của người dùng: ${home}`);
}
function py(script) {
  if (!existsSync(python)) die("CHƯA CÀI Python venv. Dùng skill viet-lach:cai-dat.");
  run(python, [path.join(plugin, "scripts", script), ...process.argv.slice(3)]);
}

const stdin = () => {
  if (process.stdin.isTTY) die("Cần nội dung từ stdin (heredoc).");
  return readFileSync(0, "utf8");
};
const jsonIn = () => { try { return JSON.parse(stdin()); } catch (e) { die(`JSON không hợp lệ: ${e.message}`); } };
/** Kết quả công cụ MCP có thể bị bọc nhiều lớp; tìm đúng phần tài liệu. */
function findDoc(v) {
  if (typeof v === "string") {
    const from = v.search(/[[{]/);
    const to = Math.max(v.lastIndexOf("}"), v.lastIndexOf("]")) + 1;
    if (from < 0) return null;
    // Cả chuỗi là JSON, hoặc JSON nằm giữa vài dòng chữ khác
    for (const s of [v, v.slice(from, to)]) {
      try { return findDoc(JSON.parse(s)); } catch { /* thử cách kế tiếp */ }
    }
    return null;
  }
  if (!v || typeof v !== "object") return null;
  if (typeof v.documentId === "string" && (v.tabs || v.body)) return v;
  for (const x of Object.values(v)) { const d = findDoc(x); if (d) return d; }
  return null;
}
async function syncDoc(id, file) {
  const doc = findDoc(file ? readFileSync(file, "utf8") : stdin());
  if (!doc) die("Không thấy tài liệu Google Doc trong dữ liệu đưa vào (có thể file bị cắt).");
  const r = await api("PUT", `essays/${id}/document`, doc);
  for (const m of r.moved) console.log(`${m.change} -> ${m.status} (duyệt qua ${m.via})`);
  printWork(r.work);
}
function printWork(w) {
  const ids = (xs) => xs.map((x) => `${x.change} = ${x.suggestionId}`).join(", ") || "không";
  console.log(`CẦN CHẤP NHẬN trong Doc: ${ids(w.accept)}`);
  console.log(`CẦN BÁC trong Doc: ${ids(w.reject)}`);
  if (w.unlinked.length) console.log(`CHƯA CÓ ĐỀ XUẤT trong Doc: ${w.unlinked.join(", ")}`);
  if (w.lost.length) console.log(`ĐỀ XUẤT BỊ XOÁ khỏi Doc, cần hỏi người viết: ${w.lost.join(", ")}`);
  for (const x of w.replies) console.log(`TRẢ LỜI TRONG DOC cho ${x.change}: ${JSON.stringify(x.replies)}`);
}
async function checkSources(id, only) {
  const all = await api("GET", `essays/${id}/sources`);
  const unknown = only.filter((x) => !all.some((s) => s.id === x));
  if (unknown.length) die(`Không có nguồn: ${unknown.join(", ")}`);
  const todo = all.filter((s) => (only.length ? only.includes(s.id) : !s.lookup || s.lookup.status === "chua_ro" || s.lookup.retracted === "chua_ro"));
  if (!todo.length) return console.log("Mọi nguồn đã tra.");
  for (const s of todo) {
    const r = await traNguon(s);
    await api("PATCH", `essays/${id}/sources/${s.id}`, { lookup: { ...r, checkedAt: new Date().toISOString() } });
    const bad = r.retracted === "co" ? "  *** BÀI ĐÃ BỊ RÚT ***" : r.retracted === "chua_ro" && r.status === "khop" ? "  (chưa rõ có bị rút không)" : "";
    console.log(`${s.id} ${s.authors} (${s.year}): ${LOOKUP[r.status]}. ${r.note}${bad}${r.doi && !s.doi ? `  DOI tìm được: ${r.doi}` : ""}`);
    await new Promise((x) => setTimeout(x, 400)); // Crossref giới hạn 5 lần mỗi giây
  }
}
const LOOKUP = { khop: "KHỚP", lech: "LỆCH THÔNG TIN", khong_thay: "KHÔNG THẤY", chua_ro: "CHƯA RÕ" };

async function checkQuote(id, evidenceId, pdf) {
  if (!evidenceId || !pdf) die(HELP);
  if (!existsSync(python)) die("CHƯA CÀI Python venv. Dùng skill viet-lach:cai-dat.");
  if (!existsSync(pdf)) die(`Không có file ${pdf}`);
  const e = (await api("GET", `essays/${id}/evidence`)).find((x) => x.id === evidenceId);
  if (!e) die(`Không có ${evidenceId}`);
  if (!e.quote?.trim()) die(`${evidenceId} chưa có câu gốc (quote).`);
  const r = spawnSync(python, [path.join(plugin, "scripts/kiem_trich.py"), "--pdf", pdf, "--cau", e.quote], { encoding: "utf8" });
  if (r.status !== 0) die(r.stderr || "Không đọc được PDF.");
  const quoteCheck = { ...JSON.parse(r.stdout), checkedAt: new Date().toISOString() };
  const saved = await api("PATCH", `essays/${id}/evidence/${evidenceId}`, { quoteCheck });
  const say = { khop: `ĐÚNG NGUYÊN VĂN, trang PDF ${quoteCheck.page}`, khong_thay: "KHÔNG THẤY TRONG PDF", chua_ro: "CHƯA RÕ" };
  console.log(`${evidenceId}: ${say[quoteCheck.status]}. ${quoteCheck.note}`);
  for (const w of saved.warnings ?? []) console.log(`  Cần đọc lại: ${w}`);
}
const print = (v) => console.log(JSON.stringify(v, null, 2));

async function buoc0() {
  console.log(readFileSync(rulesFile(), "utf8"));
  await start();
  const { activeEssayId: id, essays } = await api("GET", "essays");
  console.log(`===== Website: ${base} · thư mục dữ liệu: ${data} =====`);
  if (!id) return console.log("CHƯA CÓ BÀI NÀO.");
  const [essay, state, changes, questions, doc, sources, evidence, argument, plan] = await Promise.all([
    api("GET", `essays/${id}`), api("GET", `essays/${id}/state`),
    api("GET", `essays/${id}/changes`), api("GET", `essays/${id}/questions`),
    api("GET", `essays/${id}/document`),
    api("GET", `essays/${id}/sources`), api("GET", `essays/${id}/evidence`),
    api("GET", `essays/${id}/argument`), api("GET", `essays/${id}/outline`),
  ]);
  const by = (s) => changes.filter((c) => c.status === s);
  const revised = new Set(changes.map((c) => c.revisionOf));
  console.log(`Bài đang làm: ${JSON.stringify(essay, null, 2)}`);
  if (essays.length > 1) console.log(`Các bài khác: ${essays.filter((e) => e.id !== id).map((e) => e.id).join(", ")}`);
  console.log(`\n===== state.md =====\n${state.content || "(chưa có)"}`);
  console.log("===== Dàn bài =====");
  if (!plan) console.log("CHƯA CÓ DÀN BÀI: dựng ngay, đưa cả những gì người viết đã trả lời vào (viet-lach:dong-bo-web, references/dan-bai.md).");
  else for (const s of plan.sections) console.log(`${"  ".repeat(Math.max(0, s.level - 1))}${s.id} | ${s.title}: ${s.done ? "đủ, " : ""}${s.items.length} ý`);
  const need = (plan?.sections ?? []).flatMap((s) => s.items.filter((i) => ["can", "dang_tim", "khong_thay"].includes(i.source)).map((i) => `[${i.source}] ${s.id}: ${i.text}`));
  if (need.length) console.log(`Ý chưa có nguồn:\n${need.join("\n")}`);
  console.log(`\n===== Bản lập luận =====\n${argument.content || "(chưa có: làm bước 2, viet-lach:dung-lap-luan)"}\n`);
  console.log(`===== Thay đổi =====\nChờ duyệt: ${by("pending").map((c) => `${c.id} (${c.section}: ${c.reason})`).join("; ") || "không"}`);
  console.log(`Bản sao Google Doc: ${doc.syncedAt ? `đồng bộ lúc ${doc.syncedAt}` : "CHƯA CÓ"}`);
  printWork(doc.work);
  for (const c of by("needs_revision")) if (!revised.has(c.id)) console.log(`CẦN SỬA LẠI ${c.id} (${c.section}): ${c.note}`);
  if (changes.length) console.log(`Xem nội dung: node "${path.join(plugin, "scripts/viet-lach.mjs")}" get essays/${id}/changes`);
  const ids = (xs) => xs.map((x) => x.id).join(", ") || "không";
  console.log(`\n===== Nguồn và trích dẫn =====`);
  console.log(`BÀI ĐÃ BỊ RÚT: ${ids(sources.filter((s) => s.lookup?.retracted === "co"))}`);
  console.log(`Nguồn chưa tra xong hoặc có vấn đề: ${ids(sources.filter((s) => s.lookup?.status !== "khop"))}`);
  console.log(`Câu trích chưa khớp nguyên văn: ${ids(evidence.filter((e) => e.quoteCheck?.status !== "khop"))}`);
  console.log(`Câu trích có cảnh báo: ${ids(evidence.filter((e) => e.warnings?.length))}`);
  console.log(`\n===== Câu hỏi mở =====`);
  const open = questions.filter((q) => q.status === "open");
  console.log(open.map((q) => `${q.id} [${q.askedTo}] ${q.question}`).join("\n") || "không");
}

const [cmd, arg] = process.argv.slice(2);
const need = () => (arg ? arg.replace(/^\/?(api\/)?/, "") : die(HELP));
if (cmd === "start") { await start(); console.log(`Website đang chạy: ${base}`); }
else if (cmd === "stop") { await stop(); console.log("Website đã tắt."); }
else if (cmd === "cai-dat") install();
else if (cmd === "bang-chung") py("bang_chung.py");
else if (cmd === "kiem-tra-nop") py("kiem_tra_nop.py");
else if (cmd === "buoc-0") await buoc0();
else if (cmd === "get") print(await api("GET", need()));
else if (cmd === "post") {
  const r = await api("POST", need(), jsonIn());
  print(r);
  if (r.warnings?.length) console.error(`CẢNH BÁO ${r.id}, đọc lại trước khi làm tiếp:\n- ${r.warnings.join("\n- ")}`);
}
else if (cmd === "patch") print(await api("PATCH", need(), jsonIn()));
else if (cmd === "dong-bo-doc") await syncDoc(need(), process.argv[4]);
else if (cmd === "kiem-nguon") await checkSources(need(), process.argv.slice(4));
else if (cmd === "kiem-trich") await checkQuote(need(), process.argv[4], process.argv[5]);
else if (cmd === "put-dan-bai") { await api("PUT", `essays/${need()}/outline`, jsonIn()); console.log(`Dàn bài đã lên website: ${base}/bai/${need()}`); }
else if (cmd === "gan-nguon") print(await api("PATCH", `essays/${need()}/item`, jsonIn()));
else if (cmd === "tra-loi") print(await api("POST", `essays/${need()}/answer`, jsonIn()));
else if (cmd === "put-lap-luan") print(await api("PUT", `essays/${need()}/argument`, { content: stdin() }));
else if (cmd === "put-state") print(await api("PUT", `essays/${need()}/state`, { content: stdin() }));
else die(HELP);
