import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
const body = z.object({ action: z.enum(["publish", "unpublish", "restore"]), scheduledAt: z.string().nullable().optional(), version: z.number().optional() });
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; const input = body.parse(await req.json());
    return ok(await withService((s) => {
      const user = authUser(s, req);
      if (input.action === "publish") return s.publish(user, id, input.scheduledAt);
      if (input.action === "unpublish") return s.unpublish(user, id);
      return s.restoreVersion(user, id, input.version ?? 1);
    })); }
  catch (e) { return fail(e); }
}
