"use client";
import type { Outline, OutlineItem } from "@/lib/outline";
import type { Question, Source } from "@/lib/schema";
import { cn } from "@/lib/utils";

const SOURCE = {
  khong_can: null,
  can: ["cần nguồn", "bg-warn text-warn-ink"],
  dang_tim: ["đang tìm nguồn", "bg-secondary text-secondary-foreground"],
  co: null,
  khong_thay: ["chưa thấy nguồn", "bg-warn text-warn-ink"],
} as const;
const PILL = "ml-2 inline-block rounded-full px-2 align-[2px] font-sans text-xs leading-5 font-medium";

/** Dàn bài trên trang giấy: khung có từ đầu, ý của người viết hiện dần theo từng câu trả lời. */
export function OutlinePage({ outline, sources }: { outline: Outline; sources: Source[] }) {
  const all = outline.sections.flatMap((s) => s.items);
  const latest = outline.sections.flatMap((s) => s.items.map((i) => i.addedAt ?? "")).reduce((a, b) => (a > b ? a : b), "");
  // Tô ý vừa thêm; viết lại cả dàn thì tô hết sẽ chẳng còn chỉ ra điều gì
  const mark = all.filter((i) => i.addedAt === latest).length <= 6;
  return (
    <article className="border bg-card px-[clamp(1.25rem,5.5vw,4.25rem)] py-[clamp(1.5rem,6vw,4.5rem)] font-essay text-[1.125rem] leading-[1.6] [overflow-wrap:anywhere]">
      {outline.format && <p className="mb-6 rounded-lg bg-muted px-3 py-2 font-sans text-[0.8125rem] leading-5 text-muted-foreground">Trình bày: {outline.format}</p>}
      {outline.sections.map((s, n) => {
        const hasChildren = (outline.sections[n + 1]?.level ?? 0) > s.level && s.level > 0;
        const Tag = `h${Math.max(2, s.level + 1)}` as "h2";
        return (
          <section key={s.id} className={cn("mb-7 last:mb-0", s.level === 0 && "text-center")}>
            <Tag id={`dan-${s.id}`} className={cn("scroll-mt-24 font-bold", s.level <= 1 && "text-[1.2rem]")}>{s.title}</Tag>
            {s.need && <p className="mt-1 font-sans text-[0.8125rem] leading-5 text-muted-foreground">{s.need}</p>}
            {s.items.length > 0 ? (
              <ul className="mt-2 ml-6 list-disc text-left">{s.items.map((i) => <Item key={i.text} item={i} sources={sources} fresh={mark && i.addedAt === latest} />)}</ul>
            ) : (
              s.level > 0 && !hasChildren && <div aria-label="Chưa có ý" className="mt-3 space-y-2.5"><i className="block h-px bg-border" /><i className="block h-px w-4/5 bg-border" /></div>
            )}
          </section>
        );
      })}
    </article>
  );
}

function Item({ item: i, sources, fresh }: { item: OutlineItem; sources: Source[]; fresh: boolean }) {
  const need = SOURCE[i.source];
  const found = sources.filter((s) => i.sourceIds.includes(s.id));
  return (
    <li className="mb-1.5">
      <span className={cn(fresh && "rounded-[3px] bg-suggest box-decoration-clone px-0.5")}>{i.text}</span>
      {i.kind === "goi_y" && <span className={cn(PILL, "bg-muted text-muted-foreground")}>Claude gợi ý</span>}
      {need && <span className={cn(PILL, need[1])}>{need[0]}</span>}
      {found.map((s) => <span key={s.id} title={s.title} className="ml-2 font-sans text-[0.8125rem] text-suggest-ink">({s.authors}, {s.year})</span>)}
    </li>
  );
}

/** Lề phải khi xem dàn bài: câu đang hỏi và những câu đã trả lời. */
export function Answers({ questions, sectionTitle }: { questions: Question[]; sectionTitle: (id: string | null | undefined) => string | undefined }) {
  const mine = questions.filter((q) => q.askedTo === "nguoi-viet");
  const open = mine.filter((q) => q.status === "open");
  const done = mine.filter((q) => q.status === "answered").sort((a, b) => (b.answeredAt ?? b.createdAt).localeCompare(a.answeredAt ?? a.createdAt));
  if (!mine.length) return <p className="px-3 py-2 text-sm text-muted-foreground">Khi bạn trả lời câu hỏi của Claude, câu trả lời hiện ở đây và ý được đưa vào đúng mục.</p>;
  return (
    <div className="flex flex-col gap-3 text-sm">
      {open.map((q) => (
        <section key={q.id} className="elevation-1 rounded-xl bg-card px-3.5 py-3">
          <p className="text-muted-foreground">Đang hỏi{sectionTitle(q.sectionId) && ` · ${sectionTitle(q.sectionId)}`}</p>
          <p className="mt-0.5 font-medium">{q.question}</p>
          <p className="mt-1.5 text-muted-foreground">Trả lời trong chat với Claude.</p>
        </section>
      ))}
      {done.map((q) => (
        <section key={q.id} className="rounded-xl bg-muted px-3.5 py-3">
          <p className="text-muted-foreground">{q.question}</p>
          <p className="mt-1 whitespace-pre-wrap">{q.answer}</p>
        </section>
      ))}
    </div>
  );
}
