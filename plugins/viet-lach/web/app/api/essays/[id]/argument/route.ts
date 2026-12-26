import { handle } from "@/lib/http";
import { getArgument, putArgument } from "@/lib/store";
type Ctx = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: Ctx) =>
  handle(async () => ({ content: await getArgument((await params).id) }));
export const PUT = (req: Request, { params }: Ctx) =>
  handle(async () => putArgument((await params).id, await req.json()));
