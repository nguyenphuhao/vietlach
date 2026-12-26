// Mã nằm trong plugin (bị thay mỗi lần cập nhật); tài liệu nằm ở thư mục riêng của người dùng.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const plugin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const home = path.resolve(process.env.VIET_LACH_HOME || path.join(homedir(), "viet-lach"));
export const essays = path.join(home, "bai");
export const python = path.join(home, ".venv/bin/python");
/** Bản quy tắc người dùng đã sửa, nếu có; không thì bản gốc trong plugin. */
export const rulesFile = () => {
  const own = path.join(home, "rules.md");
  return existsSync(own) ? own : path.join(plugin, "rules.md");
};
const read = (file) => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return null; } };
const files = () => (existsSync(essays) ? readdirSync(essays).filter((f) => f.endsWith(".json")).map((f) => path.join(essays, f)) : []);
export const brokenEssays = () => files().filter((f) => !read(f));
/** Các bài, bài vừa dùng gần nhất đứng đầu. Nội dung nằm trong Claude Doc; đây chỉ giữ đường link. */
export function listEssays() {
  return files()
    .map((file) => ({ file, at: statSync(file).mtimeMs }))
    .sort((a, b) => b.at - a.at)
    .flatMap(({ file }) => read(file) ?? []);
}
