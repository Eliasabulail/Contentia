import { NextRequest } from "next/server";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; await withService((s) => s.deleteAsset(authUser(s, req), id)); return ok({ ok: true }); }
  catch (e) { return fail(e); }
}
