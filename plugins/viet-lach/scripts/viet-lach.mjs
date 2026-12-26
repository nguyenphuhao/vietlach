#!/usr/bin/env node
// Các lệnh kiểm bằng máy và sổ link của từng bài. Không cần cài gói nào.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { changeWarnings, claimWarnings } from "./doi-nghia.mjs";
import { essays, home, listEssays, plugin, python, rulesFile } from "./duong-dan.mjs";
import { traNguon } from "./tra-nguon.mjs";

const HELP = `Cách dùng: node viet-lach.mjs <lệnh>
  buoc-0                     in quy tắc, bài đang làm và link của nó
  bai <id> [--ten ..] [--doc <link Claude Doc>] [--google-doc <ID>] [--sources <ID thư mục>] [--han YYYY-MM-DD] [--buoc 1-7]
                             ghi hoặc sửa link của bài, và chuyển sang làm bài đó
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

function buoc0() {
  console.log(readFileSync(rulesFile(), "utf8"));
  const all = listEssays();
  console.log("===== Bài đang làm =====");
  if (!all.length) console.log("CHƯA CÓ BÀI NÀO.");
  else {
    console.log(JSON.stringify(all[0], null, 2));
    console.log(all[0].doc ? "Đọc tab Ghi nhớ rồi tab Dàn ý của Claude Doc trước khi làm tiếp." : "CHƯA CÓ CLAUDE DOC: tạo ngay.");
    if (all.length > 1) console.log(`Bài khác: ${all.slice(1).map((e) => e.id).join(", ")}`);
  }
  // Bản trước 1.0 lưu bài trong website ở data/
  const old = path.join(home, "data");
  const left = existsSync(old) ? readdirSync(old, { withFileTypes: true }).filter((d) => d.isDirectory() && !all.some((e) => e.id === d.name)).map((d) => d.name) : [];
  if (left.length) console.log(`BÀI TỪ BẢN CŨ, chưa chuyển sang Claude Doc: ${left.map((id) => path.join(old, id)).join(", ")}`);
}

function saveEssay() {
  const { values, positionals: [id] } = flags(["ten", "doc", "google-doc", "sources", "han", "buoc"]);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? "")) die("ID bài chỉ gồm chữ thường không dấu, số, gạch ngang.");
  if (values.doc && !/^https:\/\/claude\.ai\//.test(values.doc)) die("--doc phải là link claude.ai của Claude Doc.");
  if (values.han && !/^\d{4}-\d{2}-\d{2}$/.test(values.han)) die("--han phải có dạng YYYY-MM-DD.");
  if (values.buoc && !/^[1-7]$/.test(values.buoc)) die("--buoc từ 1 đến 7.");
  const essay = { ...(listEssays().find((e) => e.id === id) ?? { id }), ...values };
  mkdirSync(essays, { recursive: true });
  writeFileSync(path.join(essays, `${id}.json`), JSON.stringify(essay, null, 2) + "\n");
  console.log(JSON.stringify(essay, null, 2));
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

function checkQuote() {
  const { values: v } = flags(["pdf", "cau", "bai"]);
  if (!v.pdf || !v.cau) die("Cần --pdf và --cau.");
  if (!existsSync(v.pdf)) die(`Không có file ${v.pdf}`);
  const r = spawnSync(py(), [path.join(plugin, "scripts/kiem_trich.py"), "--pdf", v.pdf, "--cau", v.cau], { encoding: "utf8" });
  if (r.status !== 0) die(r.stderr || r.error?.message || "Không đọc được PDF.");
  const q = JSON.parse(r.stdout);
  console.log(`${{ khop: `ĐÚNG NGUYÊN VĂN, trang PDF ${q.page}`, khong_thay: "KHÔNG THẤY TRONG PDF", chua_ro: "CHƯA RÕ" }[q.status]}. ${q.note}`);
  if (v.bai) list("Câu trong bài so với câu gốc", claimWarnings(v.bai, v.cau));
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
