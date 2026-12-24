import { NextRequest } from "next/server";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.projectDetail(authUser(s, req), id))); }
  catch (e) { return fail(e); }
}
