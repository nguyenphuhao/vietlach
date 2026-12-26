// Máy chủ MCP (stdio) có đúng một công cụ: ghi dữ liệu bài lên website local.
// Lý do có nó: gửi JSON qua Bash thì Claude Code phải hỏi quyền mỗi lần; công cụ này cho phép một lần là đủ.
import { spawn } from "node:child_process";
import path from "node:path";
import { createInterface } from "node:readline";
import { plugin } from "./duong-dan.mjs";

const CLI = path.join(plugin, "scripts/viet-lach.mjs");
const LENH = ["put-dan-bai", "tra-loi", "gan-nguon", "put-lap-luan", "put-state", "post", "patch"];
const TOOL = {
  name: "ghi",
  description:
    "Ghi dữ liệu bài tiểu luận lên website Viết Lách chạy trên máy người dùng: dàn bài, câu trả lời, nguồn của từng ý, bản lập luận, trạng thái, nguồn, bằng chứng, thay đổi, câu hỏi. Cách dùng từng lệnh nằm trong skill viet-lach:dong-bo-web.",
  inputSchema: {
    type: "object",
    properties: {
      lenh: { type: "string", enum: LENH },
      dich: { type: "string", description: "ID bài; riêng post và patch là đường dẫn, vd. essays/<id>/sources" },
      du_lieu: { type: "object", description: "Dữ liệu JSON, cho mọi lệnh trừ put-lap-luan và put-state" },
      van_ban: { type: "string", description: "Markdown, cho put-lap-luan và put-state" },
    },
    required: ["lenh", "dich"],
  },
};

function run({ lenh, dich, du_lieu, van_ban }) {
  if (!LENH.includes(lenh) || typeof dich !== "string") return Promise.resolve({ ok: false, text: `lenh phải là một trong: ${LENH.join(", ")}; dich là chuỗi` });
  // Nút Duyệt trên website là của người viết
  if (du_lieu?.decidedVia === "web" || du_lieu?.decidedVia === "docs") return Promise.resolve({ ok: false, text: 'decidedVia "web" và "docs" không ghi bằng công cụ này được. Người viết duyệt trong chat thì dùng "chat" và chép nguyên lời họ vào note.' });
  const input = lenh === "put-lap-luan" || lenh === "put-state" ? van_ban : typeof du_lieu === "string" ? du_lieu : JSON.stringify(du_lieu ?? {});
  if (!input) return Promise.resolve({ ok: false, text: "Thiếu van_ban" });
  return new Promise((done) => {
    let text = "";
    const start = spawn(process.execPath, [CLI, "start"], { stdio: ["ignore", "ignore", "pipe"] });
    start.stderr.on("data", (d) => (text += d));
    start.on("close", (code) => {
      if (code) return done({ ok: false, text });
      const p = spawn(process.execPath, [CLI, lenh, dich]);
      p.stdout.on("data", (d) => (text += d));
      p.stderr.on("data", (d) => (text += d));
      p.on("close", (c) => done({ ok: c === 0, text }));
      p.stdin.on("error", () => {});
      p.stdin.end(input);
    });
  });
}

const send = (id, body) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, ...body }) + "\n");
for await (const line of createInterface({ input: process.stdin })) {
  let m;
  try { m = JSON.parse(line); } catch { continue; }
  if (m.id === undefined) continue; // thông báo, không cần trả lời
  if (m.method === "initialize") send(m.id, { result: { protocolVersion: m.params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "viet-lach", version: "1.0.0" } } });
  else if (m.method === "tools/list") send(m.id, { result: { tools: [TOOL] } });
  else if (m.method === "tools/call" && m.params?.name === "ghi") {
    const r = await run(m.params.arguments ?? {});
    send(m.id, { result: { content: [{ type: "text", text: r.text || "Đã ghi." }], isError: !r.ok } });
  } else if (m.method === "ping") send(m.id, { result: {} });
  else send(m.id, { error: { code: -32601, message: "Không hỗ trợ" } });
}
