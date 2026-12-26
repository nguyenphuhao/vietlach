import { handle } from "@/lib/http";
import { patchSection } from "@/lib/store";
export const PATCH = (req: Request, { params }: { params: Promise<{ id: string; section: string }> }) =>
  handle(async () => {
    const { id, section } = await params;
    return patchSection(id, section, await req.json());
  });
