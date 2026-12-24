import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.listApiKeys(authUser(s, req), id))); }
  catch (e) { return fail(e); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params;
    const input = z.object({ name: z.string().max(80).optional(), environmentKey: z.string().optional() }).parse(await req.json());
    return ok(await withService((s) => s.createApiKey(authUser(s, req), id, input.name ?? "Delivery key", input.environmentKey)), 201); }
  catch (e) { return fail(e); }
}
