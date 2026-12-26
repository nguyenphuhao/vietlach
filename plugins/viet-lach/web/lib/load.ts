import "server-only";
import { notFound } from "next/navigation";
import { ApiError, getArgument, getDocument, getEssay, getOutline, list } from "./store";

export async function loadEssay(id: string) {
  try {
    const [essay, doc, outline, argument, changes, sources, evidence, questions] = await Promise.all([
      getEssay(id), getDocument(id), getOutline(id), getArgument(id), list(id, "changes"), list(id, "sources"), list(id, "evidence"), list(id, "questions"),
    ]);
    return { essay, doc, outline, argument, changes, sources, evidence, questions };
  } catch (e) {
    if (e instanceof ApiError && e.status !== 500) notFound();
    throw e;
  }
}
export type PageProps = { params: Promise<{ id: string }> };
