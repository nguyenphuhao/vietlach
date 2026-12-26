import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import {
  changeInput, changePatch, essayInput, evidenceInput, questionInput, slug, sourceInput,
  TRANSITIONS, STATUS_LABEL,
  type Change, type CollectionName, type Collections, type Essay, type Evidence, type Question, type Source,
} from "./schema";
import { changeWarnings, claimWarnings } from "./doi-nghia";
import { convertDoc, DocError, type DocCopy } from "./google-doc";
import { answerInput, itemPatch, lostItems, outlineInput, sectionPatch, stampItems, type Outline, type OutlineItem } from "./outline";
import { docWork, isOpen, link, reconcile } from "./reconcile";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Tài liệu nằm ngoài plugin, để cập nhật hay gỡ plugin không làm mất. Phải khớp scripts/duong-dan.mjs.
const HOME = path.resolve(/* turbopackIgnore: true */ process.env.VIET_LACH_HOME || path.join(homedir(), "viet-lach"));
const DATA = path.join(HOME, "data");
const RULES = path.join(HOME, "rules.md");
const DEFAULT_RULES = path.join(process.cwd(), "../rules.md");

// Mọi lần đọc-sửa-ghi xếp hàng qua một khoá, để web và skill không đè lên nhau.
const g = globalThis as unknown as { __vietLachLock?: Promise<unknown> };
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = (g.__vietLachLock ?? Promise.resolve()).then(fn, fn);
  g.__vietLachLock = run.catch(() => undefined);
  return run;
}

async function writeAtomic(file: string, content: string) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(tmp, content, "utf8");
    await rename(tmp, file);
  } catch (e) {
    await rm(tmp, { force: true });
    throw e;
  }
}

async function readText(file: string): Promise<string | null> {
  try {
    return await readFile(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

async function readJson<T>(file: string, empty: T): Promise<T> {
  const raw = await readText(file);
  if (raw === null) return empty;
  try {
    return JSON.parse(raw) as T;
  } catch {
    // Không coi file hỏng là rỗng: lần ghi sau sẽ xoá mất dữ liệu.
    throw new ApiError(500, `File dữ liệu bị hỏng, cần sửa tay: ${path.relative(DATA, file)}`);
  }
}

const writeJson = (file: string, v: unknown) => writeAtomic(file, JSON.stringify(v, null, 2) + "\n");

function dir(id: string) {
  if (!slug.safeParse(id).success) throw new ApiError(400, "ID bài không hợp lệ");
  return path.join(DATA, id);
}

/* ---------- Bài ---------- */

type Index = { activeEssayId: string | null; essays: string[] };
const INDEX = path.join(DATA, "essays.json");
const readIndex = () => readJson<Index>(INDEX, { activeEssayId: null, essays: [] });

export async function getEssay(id: string): Promise<Essay> {
  const e = await readJson<Essay | null>(path.join(dir(id), "essay.json"), null);
  if (!e) throw new ApiError(404, `Không có bài "${id}"`);
  return e;
}

export async function listEssays() {
  const index = await readIndex();
  return { activeEssayId: index.activeEssayId, essays: await Promise.all(index.essays.map(getEssay)) };
}

export const createEssay = (body: unknown) =>
  locked(async () => {
    const input = essayInput.parse(body);
    const index = await readIndex();
    if (index.essays.includes(input.id)) throw new ApiError(409, `Đã có bài "${input.id}"`);
    const now = new Date().toISOString();
    const essay: Essay = { ...input, createdAt: now, updatedAt: now };
    await writeJson(path.join(dir(input.id), "essay.json"), essay);
    await writeJson(INDEX, { activeEssayId: input.id, essays: [...index.essays, input.id] });
    return essay;
  });

export const patchEssay = (id: string, body: unknown) =>
  locked(async () => {
    const { createdAt, updatedAt: _old, ...current } = await getEssay(id);
    void _old;
    if (typeof body !== "object" || body === null) throw new ApiError(400, "Body phải là object JSON");
    if ("id" in body && body.id !== id) throw new ApiError(400, "Không đổi được ID bài");
    const next = essayInput.parse({ ...current, ...body });
    const essay: Essay = { ...next, createdAt, updatedAt: new Date().toISOString() };
    await writeJson(path.join(dir(id), "essay.json"), essay);
    return essay;
  });

export const activateEssay = (id: string) =>
  locked(async () => {
    await getEssay(id);
    const index = await readIndex();
    await writeJson(INDEX, { ...index, activeEssayId: id });
    return { activeEssayId: id };
  });

/* ---------- Danh sách trong một bài ---------- */

const META = {
  changes: { prefix: "td", input: changeInput },
  sources: { prefix: "ng", input: sourceInput },
  evidence: { prefix: "bc", input: evidenceInput },
  questions: { prefix: "ch", input: questionInput },
} as const;

export function asCollection(name: string): CollectionName {
  if (!Object.hasOwn(META, name)) throw new ApiError(404, `Không có mục "${name}"`);
  return name as CollectionName;
}

const file = (id: string, c: CollectionName) => path.join(dir(id), `${c}.json`);

export async function list<C extends CollectionName>(id: string, c: C): Promise<Collections[C][]> {
  await getEssay(id);
  return readJson<Collections[C][]>(file(id, c), []);
}

async function requireIds(id: string, c: CollectionName, ids: string[]) {
  const have = new Set((await list(id, c)).map((x) => x.id));
  const missing = ids.filter((x) => !have.has(x));
  if (missing.length) throw new ApiError(400, `Không có trong ${c}: ${missing.join(", ")}`);
}

async function checkRefs(id: string, c: CollectionName, item: unknown) {
  if (c === "changes") {
    const x = item as Change;
    await requireIds(id, "sources", x.sourceIds);
    await requireIds(id, "evidence", x.evidenceIds);
    if (x.revisionOf) {
      const old = (await list(id, "changes")).find((y) => y.id === x.revisionOf);
      if (old?.status !== "needs_revision")
        throw new ApiError(400, "revisionOf phải trỏ tới một thay đổi đang ở trạng thái needs_revision");
    }
  }
  if (c === "evidence") await requireIds(id, "sources", [(item as Evidence).sourceId]);
}

export const addItem = (id: string, c: CollectionName, body: unknown) =>
  locked(async () => {
    const input = META[c].input.parse(body);
    const items = (await list(id, c)) as { id: string }[];
    await checkRefs(id, c, input);
    const n = Math.max(0, ...items.map((x) => Number(x.id.split("-")[1]) || 0)) + 1;
    const base = { id: `${META[c].prefix}-${n}`, ...input, createdAt: new Date().toISOString() };
    const item =
      c === "changes"
        ? { ...base, status: "pending", note: "", decidedVia: null, decidedAt: null, appliedAt: null, suggestionId: null, warnings: changeWarnings((input as Change).before, (input as Change).after) }
        : c === "evidence"
          ? { ...base, warnings: claimWarnings((input as Evidence).claimInEssay, (input as Evidence).quote) }
          : base;
    let next = [...items, item];
    const doc = c === "changes" ? await getDocument(id) : null;
    if (doc) next = link(next as Change[], doc);
    await writeJson(file(id, c), next);
    return next.at(-1);
  });

function decide(change: Change, body: unknown, doc: DocCopy | null): Change {
  const p = changePatch.parse(body);
  if (!TRANSITIONS[change.status].includes(p.status))
    throw new ApiError(409, `${change.id} đang "${STATUS_LABEL[change.status]}", không chuyển sang "${STATUS_LABEL[p.status]}" được`);
  const now = new Date().toISOString();
  if (p.status === "applied" && change.suggestionId)
    throw new ApiError(409, `${change.id} có đề xuất trong Google Doc: chấp nhận đề xuất đó rồi đồng bộ lại, website tự chuyển trạng thái`);
  if (p.status === "pending" && change.suggestionId && !isOpen(change, doc))
    throw new ApiError(409, `Đề xuất của ${change.id} đã đóng trong Google Doc, không hoàn tác ở đây được`);
  if (p.status === "applied") return { ...change, status: "applied", appliedAt: now };
  if (p.status === "pending") return { ...change, status: "pending", note: "", decidedVia: null, decidedAt: null };
  if (!p.decidedVia) throw new ApiError(400, "Thiếu decidedVia (web hoặc chat)");
  const note = p.note?.trim() ?? "";
  if (p.status === "needs_revision" && !note) throw new ApiError(400, "Cần ghi chú muốn sửa lại thế nào");
  if (p.decidedVia === "chat" && !note)
    throw new ApiError(400, "Duyệt qua chat phải ghi nguyên văn lời người viết vào note");
  return { ...change, status: p.status, note, decidedVia: p.decidedVia, decidedAt: now };
}

export const patchItem = (id: string, c: CollectionName, itemId: string, body: unknown) =>
  locked(async () => {
    const items = (await list(id, c)) as (Collections[CollectionName])[];
    const i = items.findIndex((x) => x.id === itemId);
    if (i < 0) throw new ApiError(404, `Không có ${itemId}`);
    let next: Collections[CollectionName];
    if (c === "changes") next = decide(items[i] as Change, body, await getDocument(id));
    else {
      if (typeof body !== "object" || body === null) throw new ApiError(400, "Body phải là object JSON");
      const { id: keep, createdAt, ...rest } = items[i];
      const { warnings: _w, ...current } = rest as typeof rest & { warnings?: string[] };
      void _w;
      const input = META[c].input.parse({ ...current, ...body });
      await checkRefs(id, c, input);
      // Nội dung đổi thì kết quả kiểm cũ không còn đúng
      const changed = (keys: string[]) => keys.some((k) => (input as Record<string, unknown>)[k] !== (current as Record<string, unknown>)[k]);
      if (c === "sources" && !("lookup" in body) && changed(["authors", "year", "title", "doi"])) (input as Source).lookup = null;
      if (c === "evidence" && !("quoteCheck" in body) && changed(["quote", "sourceId"])) (input as Evidence).quoteCheck = null;
      const extra = c === "evidence" ? { warnings: claimWarnings((input as Evidence).claimInEssay, (input as Evidence).quote) } : {};
      next = { id: keep, ...input, ...extra, createdAt } as Source;
    }
    items[i] = next;
    await writeJson(file(id, c), items);
    return next;
  });

/* ---------- Dàn bài ---------- */

const outlineFile = (id: string) => path.join(dir(id), "dan-bai.json");
export async function getOutline(id: string) {
  await getEssay(id);
  return readJson<Outline | null>(outlineFile(id), null);
}

function guardLoss(before: OutlineItem[], after: OutlineItem[], allowed: boolean) {
  const lost = lostItems(before, after);
  if (lost.length && !allowed)
    throw new ApiError(409, `Bản mới làm mất ${lost.length} ý: ${lost.map((t) => `“${t.slice(0, 60)}”`).join("; ")}. Giữ lại, hoặc gửi allowLoss: true khi người viết đã đồng ý bỏ`);
}

export const putOutline = (id: string, body: unknown) =>
  locked(async () => {
    const { allowLoss, ...input } = outlineInput.parse(body);
    const old = (await getOutline(id))?.sections.flatMap((s) => s.items) ?? [];
    guardLoss(old, input.sections.flatMap((s) => s.items), allowLoss);
    const now = new Date().toISOString();
    const outline: Outline = { ...input, sections: input.sections.map((s) => ({ ...s, items: stampItems(s.items, old, now) })), updatedAt: now };
    await writeJson(outlineFile(id), outline);
    return outline;
  });

async function needOutline(id: string) {
  const outline = await getOutline(id);
  if (!outline) throw new ApiError(404, "Bài chưa có dàn bài. Dùng lệnh put-dan-bai trước");
  return outline;
}
const sectionOf = (outline: Outline, sid: string) => {
  const s = outline.sections.find((x) => x.id === sid);
  if (!s) throw new ApiError(400, `Không có mục "${sid}". Các mục: ${outline.sections.map((x) => x.id).join(", ")}`);
  return s;
};

export const patchSection = (id: string, sid: string, body: unknown) =>
  locked(async () => {
    const { allowLoss, ...input } = sectionPatch.parse(body);
    const outline = await needOutline(id);
    const s = sectionOf(outline, sid);
    // parse() điền mặc định cho trường vắng mặt; chỉ lấy trường người gọi thật sự gửi
    const sent = Object.fromEntries(Object.entries(input).filter(([k]) => k in (body as object)));
    const now = new Date().toISOString();
    if (sent.items) {
      guardLoss(s.items, input.items!, allowLoss);
      sent.items = stampItems(input.items!, s.items, now);
    }
    Object.assign(s, sent);
    outline.updatedAt = now;
    await writeJson(outlineFile(id), outline);
    return s;
  });

export const patchOutlineItem = (id: string, body: unknown) =>
  locked(async () => {
    const { section, text, newText, ...rest } = itemPatch.parse(body);
    const outline = await needOutline(id);
    const s = sectionOf(outline, section);
    const item = s.items.find((i) => i.text === text);
    if (!item) throw new ApiError(404, `Mục "${section}" không có ý này. Các ý: ${s.items.map((i) => `“${i.text}”`).join("; ") || "chưa có"}`);
    if (rest.sourceIds) await requireIds(id, "sources", rest.sourceIds);
    Object.assign(item, rest, newText ? { text: newText } : {});
    outline.updatedAt = new Date().toISOString();
    await writeJson(outlineFile(id), outline);
    const left = outline.sections.flatMap((x) => x.items.filter((i) => i.source === "can" || i.source === "dang_tim").map((i) => ({ section: x.id, text: i.text })));
    return { item, stillNeedSource: left };
  });

export const recordAnswer = (id: string, body: unknown) =>
  locked(async () => {
    const input = answerInput.parse(body);
    const outline = await needOutline(id);
    const now = new Date().toISOString();
    await requireIds(id, "sources", input.add.flatMap((i) => i.sourceIds));
    for (const { section, ...item } of input.add) {
      const s = sectionOf(outline, section);
      if (!s.items.some((i) => i.text === item.text)) s.items.push({ ...item, addedAt: now });
    }
    if (input.next?.sectionId) sectionOf(outline, input.next.sectionId);

    const questions = await list(id, "questions");
    const make = (q: Partial<Question>): Question => ({
      id: `ch-${Math.max(0, ...questions.map((x) => Number(x.id.split("-")[1]) || 0)) + 1}`,
      ...questionInput.parse({ question: "?" }), ...q, createdAt: now,
    });
    const closed = { status: "answered" as const, answer: input.answer, answeredAt: now };
    if (input.questionId) {
      const q = questions.find((x) => x.id === input.questionId);
      if (!q) throw new ApiError(404, `Không có câu hỏi ${input.questionId}`);
      Object.assign(q, closed);
    } else if (input.question?.trim()) {
      questions.push(make({ question: input.question.trim(), sectionId: input.add[0]?.section ?? null, ...closed }));
    } else throw new ApiError(400, "Cần questionId, hoặc question nếu câu hỏi chưa được ghi");
    const next = input.next && make(input.next);
    if (next) questions.push(next);

    outline.updatedAt = now;
    await writeJson(outlineFile(id), outline);
    await writeJson(file(id, "questions"), questions);
    return { nextQuestionId: next?.id ?? null, sections: outline.sections.map((s) => `${s.id}: ${s.items.length} ý${s.done ? ", đủ" : ""}`) };
  });

/* ---------- Bản sao Google Doc ---------- */

export async function getDocument(id: string) {
  await getEssay(id);
  return readJson<DocCopy | null>(path.join(dir(id), "document.json"), null);
}

export async function documentStatus(id: string) {
  const doc = await getDocument(id);
  const changes = await list(id, "changes");
  return { syncedAt: doc?.syncedAt ?? null, revisionId: doc?.revisionId ?? null, work: docWork(changes, doc) };
}

export const putDocument = (id: string, body: unknown) =>
  locked(async () => {
    const essay = await getEssay(id);
    const now = new Date().toISOString();
    let doc: DocCopy;
    try {
      doc = convertDoc(body, now);
    } catch (e) {
      throw e instanceof DocError ? new ApiError(400, e.message) : e;
    }
    if (doc.documentId !== essay.docId)
      throw new ApiError(400, `Đây là Doc ${doc.documentId}, còn bài "${id}" gắn với ${essay.docId || "(chưa có docId)"}`);
    const before = await list(id, "changes");
    const after = reconcile(before, doc, now);
    await writeJson(path.join(dir(id), "document.json"), doc);
    await writeJson(file(id, "changes"), after);
    const moved = after.filter((c, i) => c.status !== before[i].status).map((c) => ({ change: c.id, status: c.status, via: c.decidedVia }));
    return { revisionId: doc.revisionId, moved, work: docWork(after, doc) };
  });

/* ---------- state.md, rules.md, ảnh ---------- */

const markdown = (v: unknown) => {
  const content = (v as { content?: unknown } | null)?.content;
  if (typeof content !== "string" || !content.trim()) throw new ApiError(400, "Cần { content: chuỗi không rỗng }");
  return content.endsWith("\n") ? content : content + "\n";
};

export async function getState(id: string) {
  await getEssay(id);
  return (await readText(path.join(dir(id), "state.md"))) ?? "";
}
export const putState = (id: string, body: unknown) =>
  locked(async () => {
    await getEssay(id);
    await writeAtomic(path.join(dir(id), "state.md"), markdown(body));
    return { ok: true };
  });

export async function getArgument(id: string) {
  await getEssay(id);
  return (await readText(path.join(dir(id), "lap-luan.md"))) ?? "";
}
export const putArgument = (id: string, body: unknown) =>
  locked(async () => {
    await getEssay(id);
    await writeAtomic(path.join(dir(id), "lap-luan.md"), markdown(body));
    return { ok: true };
  });

export async function getRules() {
  const t = (await readText(RULES)) ?? (await readText(DEFAULT_RULES));
  if (t === null) throw new ApiError(500, "Không thấy rules.md");
  return t;
}
export const putRules = (body: unknown) =>
  locked(async () => {
    await writeAtomic(RULES, markdown(body));
    return { ok: true };
  });

export async function readEvidenceImage(id: string, name: string) {
  if (!/^[\w.-]+\.png$/i.test(name)) throw new ApiError(400, "Tên ảnh không hợp lệ");
  try {
    return await readFile(path.join(dir(id), "evidence", name));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new ApiError(404, `Không có ảnh ${name}`);
    throw e;
  }
}

export const evidenceDir = (id: string) => path.join(dir(id), "evidence");
export const dataDir = DATA;
