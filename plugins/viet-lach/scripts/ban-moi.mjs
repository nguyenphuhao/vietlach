// Hỏi GitHub số phiên bản mới nhất của plugin. Chỉ tải một file công khai, không gửi gì đi.
import { readFileSync } from "node:fs";
import path from "node:path";
import { plugin } from "./duong-dan.mjs";

const URL_MOI = process.env.VIET_LACH_BAN_MOI ?? "https://raw.githubusercontent.com/nguyenphuhao/vietlach/main/plugins/viet-lach/.claude-plugin/plugin.json";
const parts = (v) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split(".").map(Number) : null);

/** Số phiên bản mới hơn bản đang chạy; null nếu không có hoặc không hỏi được. */
export async function banMoi() {
  if (!URL_MOI) return null;
  try {
    const r = await fetch(URL_MOI, { signal: AbortSignal.timeout(2_000) });
    const latest = r.ok ? (await r.json()).version : "";
    const [a, b] = [parts(latest), parts(JSON.parse(readFileSync(path.join(plugin, ".claude-plugin/plugin.json"), "utf8")).version)];
    const i = a && b ? a.findIndex((n, k) => n !== b[k]) : -1;
    return i >= 0 && a[i] > b[i] ? latest : null;
  } catch { return null; }
}
