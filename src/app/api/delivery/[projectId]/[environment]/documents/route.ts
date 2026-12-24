import { NextRequest } from "next/server";
import { fail, ok, withService } from "@/lib/http";
// Delivery API: published content only. Key via x-api-key or Authorization: Bearer.
export async function GET(req: NextRequest, ctx: { params: Promise<{ projectId: string; environment: string }> }) {
  try {
    const { projectId, environment } = await ctx.params;
    const key = req.headers.get("x-api-key") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const u = req.nextUrl.searchParams;
    const data = await withService((s) => s.delivery(key, projectId, environment, {
      type: u.get("type") ?? undefined, slug: u.get("slug") ?? undefined, locale: u.get("locale") ?? "en",
    }));
    return ok({ data, count: data.length });
  } catch (e) { return fail(e); }
}
