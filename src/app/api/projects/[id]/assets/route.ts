import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
import { storageAdapter } from "@/lib/storage";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.listAssets(authUser(s, req), id))); }
  catch (e) { return fail(e); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params;
    const input = z.object({ filename: z.string().min(1), mimeType: z.string(), size: z.number(), altText: z.string().optional(), dataUrl: z.string().startsWith("data:") }).parse(await req.json());
    const adapter = storageAdapter();
    const stored = await adapter.put(input);
    return ok(await withService((s) => s.addAsset(authUser(s, req), id, { ...input, url: stored.url, storage: adapter.kind })), 201); }
  catch (e) { return fail(e); }
}
