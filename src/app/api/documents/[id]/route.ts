import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.docFor(authUser(s, req), id, "content:read"))); }
  catch (e) { return fail(e); }
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params;
    const input = z.object({ data: z.record(z.unknown()) }).parse(await req.json());
    return ok(await withService((s) => s.updateDocument(authUser(s, req), id, input.data))); }
  catch (e) { return fail(e); }
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; await withService((s) => s.deleteDocument(authUser(s, req), id)); return ok({ ok: true }); }
  catch (e) { return fail(e); }
}
