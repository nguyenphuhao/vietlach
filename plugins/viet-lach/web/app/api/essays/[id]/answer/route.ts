import { handle } from "@/lib/http";
import { recordAnswer } from "@/lib/store";
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => recordAnswer((await params).id, await req.json()), 201);
