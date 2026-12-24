import { NextRequest } from "next/server";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.revokeApiKey(authUser(s, req), id))); }
  catch (e) { return fail(e); }
}
