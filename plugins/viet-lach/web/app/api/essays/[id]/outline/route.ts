import { handle } from "@/lib/http";
import { getOutline, putOutline } from "@/lib/store";
type Ctx = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: Ctx) => handle(async () => getOutline((await params).id));
export const PUT = (req: Request, { params }: Ctx) => handle(async () => putOutline((await params).id, await req.json()));
