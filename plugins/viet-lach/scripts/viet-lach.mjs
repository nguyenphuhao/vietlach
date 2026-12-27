#!/usr/bin/env node
// Các lệnh kiểm bằng máy và sổ link của từng bài. Không cần cài gói nào.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { changeWarnings, claimWarnings } from "./doi-nghia.mjs";
import { brokenEssays, essays, home, listEssays, plugin, python, rulesFile } from "./duong-dan.mjs";
import { banMoi } from "./ban-moi.mjs";
import { traNguon } from "./tra-nguon.mjs";

const HELP = `Cách dùng: node viet-lach.mjs <lệnh>
  buoc-0                     in quy tắc, bài đang làm và link của nó
  bai <id> [--ten ..] [--nganh ..] [--doc <link Claude Doc>] [--google-doc <ID>] [--drive <ID thư mục bài>] [--sources <ID thư mục Nguồn>] [--han "YYYY-MM-DD HH:MM"] [--buoc 1-7] [--quyen "doc,tai,trinh-duyet,agent,drive"] [--cach cap|tu-dong]
                             ghi hoặc sửa link của bài, tạo thư mục trên máy, và chuyển sang làm bài đó; bài mới phải có --ten
  kiem-nguon --tac-gia .. --nam .. --ten .. [--doi ..]     nguồn có thật không, có bị rút không
  kiem-trich --pdf <file> --cau "câu gốc" [--bai "câu trong bài"]   câu gốc có đúng nguyên văn không, bài có nói quá không
  so-cau --truoc ".." --sau ".."     sửa câu có làm đổi nghĩa không
  bang-chung    <tham số>    ảnh trang PDF có tô màu (--help để xem tham số)
  kiem-tra-nop  <tham số>    kiểm tra bản PDF trước khi nộp (--help để xem tham số)
  cai-dat                    tạo Python venv có Pillow cho lệnh bang-chung
Sổ link: ${essays}`;

const die = (m) => { console.error(m); process.exit(1); };
const [cmd, ...rest] = process.argv.slice(2);
const flags = (names, args = rest) => {
  try {
    return parseArgs({ args, options: Object.fromEntries(names.map((n) => [n, { type: "string" }])), allowPositionals: true });
  } catch (e) { die(`${e.message}\n\n${HELP}`); }
};
const run = (bin, args) => {
  const r = spawnSync(bin, args, { stdio: "inherit" });
  if (r.error) die(`Không chạy được ${bin}: ${r.error.message}. Xem skills/tieu-luan/references/cai-dat.md.`);
  if (r.status) process.exit(r.status);
};
const py = () => (existsSync(python) ? python : "python3");

async function buoc0() {
  console.log(readFileSync(rulesFile(), "utf8"));
  const all = listEssays();
  console.log("===== Bài đang làm =====");
  if (!all.length) console.log("CHƯA CÓ BÀI NÀO.");
  else {
    console.log(JSON.stringify(all[0], null, 2));
    console.log(all[0].doc ? "Đọc tab Ghi nhớ rồi tab Dàn ý của Claude Doc trước khi làm tiếp." : "CHƯA CÓ CLAUDE DOC: tạo ngay.");
    const con = daysLeft(all[0].han);
    if (con === null) console.log("CHƯA CÓ HẠN NỘP: tìm trong đề, không có thì hỏi, rồi lưu bằng --han.");
    else if (con.late) console.log(`ĐÃ QUA HẠN NỘP${con.days ? ` ${-con.days} ngày` : ""} (${all[0].han}): hỏi người viết bài đã nộp chưa hay được gia hạn.`);
    else console.log(`HẠN NỘP: ${con.days === 0 ? "HÔM NAY" : `còn ${con.days} ngày`} (${all[0].han}).${con.days <= 3 ? " SÁT HẠN: làm theo mục \"Khi sát hạn\"." : ""}`);
    if (all[0].quyen === undefined) console.log("CHƯA XIN QUYỀN: hỏi một lần theo mục \"Xin quyền một lần\".");
    if (all[0].cach) console.log(`Cách làm đã chọn: ${CACH[all[0].cach] ?? all[0].cach}.`);
    else if (!(Number(all[0].buoc) > 2)) console.log("CHƯA CHỌN CÁCH LÀM: hỏi theo mục \"Chọn cách làm\".");
    if (!all[0].nganh) console.log("CHƯA CÓ NGÀNH: xác nhận với người viết rồi lưu bằng --nganh.");
    const sources = path.join(folder(all[0].id), "nguon");
    const pdfs = existsSync(sources) ? readdirSync(sources).filter((f) => /\.pdf$/i.test(f)) : [];
    console.log(`Thư mục: ${folder(all[0].id)}. PDF nguồn: ${pdfs.join("; ") || "chưa có"}`);
    const own = path.join(home, "noi-tim.md");
    if (existsSync(own)) console.log(`Nơi tìm nguồn riêng của người viết: ${own}`);
    if (all.length > 1) console.log(`Bài khác: ${all.slice(1).map((e) => e.id).join(", ")}`);
  }
  if (!existsSync(python)) console.log("CHƯA CÀI Pillow (để chụp ảnh bằng chứng ở bước 5): xin cài một lần cùng lúc xin quyền, lệnh cai-dat.");
  for (const f of brokenEssays()) console.log(`FILE HỎNG, không đọc được link: ${f}. Hỏi người viết link Doc rồi sửa file này, đừng tạo bài mới.`);
  const newer = await banMoi();
  if (newer) console.log(`CÓ BẢN MỚI ${newer} của plugin.`);
  // Bản trước 1.0 lưu bài trong website ở data/
  const old = path.join(home, "data");
  const left = existsSync(old) ? readdirSync(old, { withFileTypes: true }).filter((d) => d.isDirectory() && !all.some((e) => e.id === d.name)).map((d) => d.name) : [];
  if (left.length) console.log(`BÀI TỪ BẢN CŨ, chưa chuyển sang Claude Doc: ${left.map((id) => path.join(old, id)).join(", ")}`);
}

/** Thư mục của bài: đề, PDF nguồn, bản nộp. Tạo lại nếu thiếu, không đụng file đang có. */
const folder = (id) => path.join(essays, id);
const makeFolders = (id) => ["de", "nguon", "bang-chung", "bai-nop"].forEach((d) => mkdirSync(path.join(folder(id), d), { recursive: true }));

/** Các việc người viết cho làm mà không hỏi lại, xem skills/tieu-luan/SKILL.md. */
const CACH = { cap: "làm cặp với AI", "tu-dong": "AI tự đóng nhiều vai, người viết quyết định" };
const QUYEN = ["doc", "tai", "trinh-duyet", "agent", "drive"];

const realDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

const deadline = (han) => {
  const [, day, time] = /^(\S+?)(?:[ T]([01]\d|2[0-3]):([0-5]\d))?$/.exec(han) ? [0, han.slice(0, 10), han.slice(11)] : [];
  return day && realDate(day) && (han.length === 10 || han.length === 16) ? { day, time } : null;
};
/** Số ngày từ hôm nay (giờ máy) tới hạn nộp, và đã qua giờ nộp chưa; null khi chưa có hạn. */
const daysLeft = (han) => {
  const d = han && deadline(han);
  if (!d) return null;
  const now = new Date();
  const days = Math.round((Date.parse(d.day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  const clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return { days, late: days < 0 || (days === 0 && !!d.time && clock > d.time) };
};

function saveEssay() {
  const { values, positionals: [id] } = flags(["ten", "nganh", "doc", "google-doc", "drive", "sources", "han", "buoc", "quyen", "cach"]);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? "")) die("ID bài chỉ gồm chữ thường không dấu, số, gạch ngang.");
  if (values.doc && !/^https:\/\/claude\.ai\//.test(values.doc)) die("--doc phải là link claude.ai của Claude Doc.");
  if (values.han && !deadline(values.han)) die('--han phải là ngày có thật, dạng YYYY-MM-DD hoặc "YYYY-MM-DD HH:MM".');
  if (values.buoc && !/^[1-7]$/.test(values.buoc)) die("--buoc từ 1 đến 7.");
  const la = (values.quyen || "").split(",").filter((q) => q && !QUYEN.includes(q));
  if (la.length) die(`--quyen chỉ nhận: ${QUYEN.join(", ")}. Không nhận: ${la.join(", ")}.`);
  if (values.cach && !CACH[values.cach]) die(`--cach chỉ nhận: ${Object.keys(CACH).join(", ")}.`);
  const file = path.join(essays, `${id}.json`);
  const all = listEssays();
  const old = all.find((e) => e.id === id);
  if (!old && existsSync(file)) die(`${file} đang hỏng. Sửa file này trước, ghi đè sẽ mất link Doc.`);
  if (!old && !values.ten) die(`Chưa có bài "${id}".${all.length ? ` Đang có: ${all.map((e) => e.id).join(", ")}.` : ""} Bài mới thì thêm --ten.`);
  const essay = { ...(old ?? { id }), ...values };
  mkdirSync(essays, { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(essay, null, 2) + "\n");
  renameSync(`${file}.tmp`, file);
  makeFolders(id);
  console.log(JSON.stringify(essay, null, 2));
  console.log(`Thư mục: ${folder(id)} (de, nguon, bang-chung, bai-nop)`);
}

async function checkSource() {
  const { values: v } = flags(["tac-gia", "nam", "ten", "doi"]);
  if (!v["tac-gia"] || !v.nam || !v.ten) die("Cần --tac-gia, --nam, --ten.");
  const r = await traNguon({ authors: v["tac-gia"], year: v.nam, title: v.ten, doi: v.doi ?? "" });
  const say = { khop: "KHỚP", lech: "LỆCH THÔNG TIN", khong_thay: "KHÔNG THẤY", chua_ro: "CHƯA RÕ" };
  const pulled = r.retracted === "co" ? "  *** BÀI ĐÃ BỊ RÚT ***" : r.retracted === "chua_ro" && r.status === "khop" ? "  (chưa rõ có bị rút không)" : "";
  console.log(`${say[r.status]}. ${r.note}${pulled}${r.doi && !v.doi ? `  DOI tìm được: ${r.doi}` : ""}`);
}

const list = (title, warnings) => console.log(warnings.length ? `${title}:\n- ${warnings.join("\n- ")}` : `${title}: không thấy dấu hiệu nào. Chưa phải là đúng, vẫn phải tự đọc.`);

/** Trả phần đã lược về chỗ dấu "...", để so với bài bằng câu đầy đủ. */
const restore = (quote, cut = []) => cut.reduce((s, c) => s.replace(/\[?(?:\.{3}|…)\]?/, () => ` ${c} `), quote);

function checkQuote() {
  const { values: v } = flags(["pdf", "cau", "bai"]);
  if (!v.pdf || !v.cau) die("Cần --pdf và --cau.");
  if (!existsSync(v.pdf)) die(`Không có file ${v.pdf}`);
  const r = spawnSync(py(), [path.join(plugin, "scripts/kiem_trich.py"), "--pdf", v.pdf, "--cau", v.cau], { encoding: "utf8" });
  if (r.status !== 0) die(r.stderr || r.error?.message || "Không đọc được PDF.");
  const q = JSON.parse(r.stdout);
  console.log(`${{ khop: `${q.luoc ? "KHỚP TỪNG ĐOẠN, CÓ LƯỢC" : "ĐÚNG NGUYÊN VĂN"}, trang PDF ${q.page}`, khac_dau: `KHÁC DẤU, trang PDF ${q.page}`, khong_thay: "KHÔNG THẤY TRONG PDF", chua_ro: "CHƯA RÕ" }[q.status]}. ${q.note}`);
  if (v.bai) list("Câu trong bài so với câu gốc", claimWarnings(v.bai, restore(v.cau, q.luoc)));
}

function compare() {
  const { values: v } = flags(["truoc", "sau"]);
  if (v.truoc === undefined || v.sau === undefined) die("Cần --truoc và --sau (để trống nếu là câu mới hay câu bỏ).");
  list("Sửa câu", changeWarnings(v.truoc, v.sau));
}

function install() {
  mkdirSync(home, { recursive: true });
  if (!existsSync(python)) run("python3", ["-m", "venv", path.join(home, ".venv")]);
  run(python, ["-m", "pip", "install", "--quiet", "pillow"]);
  console.log("Đã cài.");
}

const COMMANDS = {
  "buoc-0": buoc0, bai: saveEssay, "kiem-nguon": checkSource, "kiem-trich": checkQuote, "so-cau": compare, "cai-dat": install,
  "bang-chung": () => (existsSync(python) ? run(python, [path.join(plugin, "scripts/bang_chung.py"), ...rest]) : die("CHƯA CÀI Pillow. Xem skills/tieu-luan/references/cai-dat.md.")),
  "kiem-tra-nop": () => run(py(), [path.join(plugin, "scripts/kiem_tra_nop.py"), ...rest]),
};
await (COMMANDS[cmd] ?? (() => die(HELP)))();
