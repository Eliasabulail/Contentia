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
    // Authenticate and authorize before touching storage, so unauthenticated
    // requests cannot invoke the storage adapter at all.
    return ok(await withService(async (s) => {
      const user = authUser(s, req);
      s.require(user, id, "assets:write");
      const stored = await adapter.put(input);
      return s.addAsset(user, id, { ...input, url: stored.url, storage: adapter.kind });
    }), 201); }
  catch (e) { return fail(e); }
}
