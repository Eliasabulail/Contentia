import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; const u = req.nextUrl.searchParams;
    return ok(await withService((s) => s.listDocuments(authUser(s, req), id, u.get("q") ?? "", u.get("type") ?? "", u.get("status") ?? ""))); }
  catch (e) { return fail(e); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params;
    const input = z.object({ typeName: z.string(), data: z.record(z.unknown()), environmentKey: z.string().optional() }).parse(await req.json());
    return ok(await withService((s) => s.createDocument(authUser(s, req), id, input.typeName, input.data, input.environmentKey)), 201); }
  catch (e) { return fail(e); }
}
