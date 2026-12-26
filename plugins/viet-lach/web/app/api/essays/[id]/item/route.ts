import { handle } from "@/lib/http";
import { patchOutlineItem } from "@/lib/store";
export const PATCH = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => patchOutlineItem((await params).id, await req.json()));
