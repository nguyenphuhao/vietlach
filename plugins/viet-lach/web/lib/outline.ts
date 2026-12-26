import { z } from "zod";
import { slug } from "./schema";

const text = z.string().trim().min(1);

export const outlineItem = z.strictObject({
  text,
  /** y: ý của người viết. goi_y: Claude gợi ý. */
  kind: z.enum(["y", "goi_y"]).default("y"),
  /** Việc tìm nguồn cho ý này. */
  source: z.enum(["khong_can", "can", "dang_tim", "co", "khong_thay"]).default("khong_can"),
  sourceIds: z.array(z.string()).default([]),
  /** Máy chủ ghi khi ý xuất hiện lần đầu. */
  addedAt: z.string().optional(),
});

export const outlineSection = z.strictObject({
  id: slug,
  title: text,
  /** 0: phần ngoài thân bài (bìa, mục lục, danh mục); 1–3: cấp tiêu đề. */
  level: z.number().int().min(0).max(3).default(1),
  /** Đề đòi hỏi gì ở mục này, kèm vị trí trong đề. */
  need: z.string().default(""),
  items: z.array(outlineItem).default([]),
  /** Người viết đã nói là mục này đủ ý. */
  done: z.boolean().default(false),
});

export const outlineInput = z
  .strictObject({
    /** Quy định trình bày và nguồn của quy định đó. */
    format: z.string().default(""),
    sections: z.array(outlineSection).min(1),
    /** Bắt buộc true khi bản mới bỏ bớt ý đang có. */
    allowLoss: z.boolean().default(false),
  })
  .refine((o) => new Set(o.sections.map((s) => s.id)).size === o.sections.length, "id các mục bị trùng");

export const sectionPatch = outlineSection.omit({ id: true }).partial().extend({ allowLoss: z.boolean().default(false) });

/** Đổi một ý trong dàn bài, tìm theo đúng chữ của ý. */
export const itemPatch = z
  .strictObject({
    section: z.string(),
    text,
    newText: text.optional(),
    source: outlineItem.shape.source.removeDefault().optional(),
    sourceIds: z.array(z.string()).optional(),
  })
  .refine((p) => p.source !== "co" || !!p.sourceIds?.length, "source là co thì phải có sourceIds");

/** Ghi một câu trả lời: đóng câu hỏi, đưa ý vào các mục, mở câu kế tiếp. */
export const answerInput = z.strictObject({
  /** Câu đang mở trên website; bỏ trống nếu câu đó chưa được ghi. */
  questionId: z.string().optional(),
  question: z.string().optional(),
  /** Lời người viết, giữ nguyên văn hoặc rút gọn đúng ý. */
  answer: text,
  add: z.array(outlineItem.omit({ addedAt: true }).extend({ section: z.string() })).default([]),
  next: z.strictObject({ question: text, context: z.string().default(""), sectionId: z.string().nullable().default(null) }).optional(),
});

export type OutlineItem = z.output<typeof outlineItem>;
export type OutlineSection = z.output<typeof outlineSection>;
export type Outline = { format: string; sections: OutlineSection[]; updatedAt: string };

/** Những ý có trong bản cũ mà bản mới không còn. */
export const lostItems = (before: OutlineItem[], after: OutlineItem[]) => {
  const keep = new Set(after.map((i) => i.text));
  return before.filter((i) => !keep.has(i.text)).map((i) => i.text);
};

/** Giữ thời điểm của ý cũ, ghi thời điểm cho ý mới. */
export const stampItems = (items: OutlineItem[], old: OutlineItem[], now: string) => {
  const at = new Map(old.map((i) => [i.text, i.addedAt]));
  return items.map((i) => ({ ...i, addedAt: at.get(i.text) ?? now }));
};
