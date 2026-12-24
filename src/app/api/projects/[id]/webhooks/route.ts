import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.listWebhooks(authUser(s, req), id))); }
  catch (e) { return fail(e); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params;
    const input = z.object({ url: z.string().url(), events: z.array(z.string()).default(["document.published"]) }).parse(await req.json());
    return ok(await withService((s) => s.createWebhook(authUser(s, req), id, input.url, input.events)), 201); }
  catch (e) { return fail(e); }
}
