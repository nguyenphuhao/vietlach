// SessionStart (compact|resume): đưa rules.md và link bài đang làm trở lại ngữ cảnh.
// Chạy cho mọi phiên đã đụng tới Viết Lách, dù có gọi skill hay không; phiên khác thì im lặng.
import { createReadStream, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { listEssays, rulesFile } from "../scripts/duong-dan.mjs";

const LIMIT = 8500; // Claude Code cắt phần nạp vào ở 10.000 ký tự
const USED = [/<command-name>\/viet-lach:/, /"skill"\s*:\s*"viet-lach:/, /viet-lach\.mjs/];
const docId = (essay) => essay.doc?.split(/[/-]/).at(-1);

/** Phiên có dùng Viết Lách không, và bài nào có link Doc xuất hiện sau cùng trong phiên. */
async function readSession(transcript, essays) {
  let used = false;
  let essay;
  if (!transcript) return { used, essay };
  try {
    for await (const line of createInterface({ input: createReadStream(transcript) })) {
      used ||= USED.some((re) => re.test(line));
      essay = essays.find((e) => docId(e) && line.includes(docId(e))) ?? essay;
    }
  } catch { /* không đọc được transcript thì dùng những gì đã thấy */ }
  return { used: used || !!essay, essay };
}

let input = {};
try { input = JSON.parse(readFileSync(0, "utf8")); } catch { /* bỏ qua */ }
const essays = listEssays();
const { used, essay } = await readSession(input.transcript_path, essays);
if (!used) process.exit(0);

const file = rulesFile();
const rules = readFileSync(file, "utf8").trim();
const others = essays.slice(0, 5).map((e) => `${e.id} (${e.ten})`).join("; ");
process.stdout.write(`Phiên này đang dùng plugin viet-lach và vừa được ${input.source === "compact" ? "compact" : "mở lại"}. Dùng quy tắc dưới đây thay cho bản tóm tắt nếu hai bên khác nhau.

===== rules.md =====
${rules.length <= LIMIT ? rules : `${rules.slice(0, LIMIT)}\n[BỊ CẮT: đọc đủ tại ${file} trước khi làm tiếp]`}

===== Bài đang làm =====
${essay ? `${JSON.stringify(essay)}\nBản tóm tắt có thể thiếu hoặc cũ: đọc lại tab Ghi nhớ và tab Dàn ý của Claude Doc trước khi hỏi hay viết tiếp.` : others ? `Chưa rõ phiên này làm bài nào: không thấy link Doc nào trong phiên. Xem bản tóm tắt, không có thì hỏi người viết; đừng tự mở bài. Trên máy có: ${others}` : "(chưa có bài nào)"}
`);
