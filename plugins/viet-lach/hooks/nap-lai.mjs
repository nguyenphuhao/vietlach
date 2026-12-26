// SessionStart (compact|resume): đưa rules.md và link bài đang làm trở lại ngữ cảnh.
// Chỉ chạy cho phiên đã dùng skill viet-lach, để không làm phiền phiên của dự án khác.
import { createReadStream, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { listEssays, rulesFile } from "../scripts/duong-dan.mjs";

const LIMIT = 8500; // Claude Code cắt phần nạp vào ở 10.000 ký tự
const USED = [/<command-name>\/viet-lach:/, /"skill"\s*:\s*"viet-lach:/];
async function usedPlugin(transcript) {
  if (!transcript) return false;
  try {
    for await (const line of createInterface({ input: createReadStream(transcript) }))
      if (USED.some((re) => re.test(line))) return true;
  } catch { /* không đọc được transcript thì coi như không dùng */ }
  return false;
}

let input = {};
try { input = JSON.parse(readFileSync(0, "utf8")); } catch { /* bỏ qua */ }
if (!(await usedPlugin(input.transcript_path))) process.exit(0);

const file = rulesFile();
const rules = readFileSync(file, "utf8").trim();
const essay = listEssays()[0];
process.stdout.write(`Phiên này đang dùng plugin viet-lach và vừa được ${input.source === "compact" ? "compact" : "mở lại"}. Dùng quy tắc dưới đây thay cho bản tóm tắt nếu hai bên khác nhau.

===== rules.md =====
${rules.length <= LIMIT ? rules : `${rules.slice(0, LIMIT)}\n[BỊ CẮT: đọc đủ tại ${file} trước khi làm tiếp]`}

===== Bài đang làm =====
${essay ? `${JSON.stringify(essay)}\nBản tóm tắt có thể thiếu hoặc cũ: đọc lại tab Ghi nhớ và tab Dàn ý của Claude Doc trước khi hỏi hay viết tiếp.` : "(chưa có bài nào)"}
`);
