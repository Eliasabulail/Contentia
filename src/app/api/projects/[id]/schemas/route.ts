import { NextRequest } from "next/server";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.documentTypes(authUser(s, req), id))); }
  catch (e) { return fail(e); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; const body = await req.json();
    return ok(await withService((s) => s.createDocumentType(authUser(s, req), id, body)), 201); }
  catch (e) { return fail(e); }
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; const body = await req.json() as { name?: unknown };
    const typeName = typeof body?.name === "string" ? body.name : "";
    return ok(await withService((s) => s.updateDocumentType(authUser(s, req), id, typeName, body))); }
  catch (e) { return fail(e); }
}
