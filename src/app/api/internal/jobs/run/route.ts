import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { fail, ok, withService } from "@/lib/http";
import { CmsError } from "@/lib/core";
import { isDemoMode } from "@/lib/runtime";
// Worker endpoint: scheduled publishing + webhook outbox. CRON_SECRET is
// required whenever a database is configured; only demo mode is open, for
// local testing. Failing closed matters: this endpoint publishes content
// and fires outbound webhooks.
export async function POST(req: NextRequest) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret && !isDemoMode()) throw new CmsError(503, "CRON_SECRET is not configured");
    if (secret) {
      const provided = Buffer.from(req.headers.get("x-cron-secret") ?? "");
      const expected = Buffer.from(secret);
      if (provided.length !== expected.length || !timingSafeEqual(provided, expected))
        throw new CmsError(401, "invalid cron secret");
    }
    return ok(await withService(async (s) => {
      const published = s.runScheduled();
      const outbox = await s.processOutbox();
      return { scheduledPublished: published, outbox };
    }));
  } catch (e) { return fail(e); }
}
