import { NextRequest } from "next/server";
import { fail, ok, withService } from "@/lib/http";
import { CmsError } from "@/lib/core";
// Worker endpoint: scheduled publishing + webhook outbox. Protect with
// CRON_SECRET in production; open in demo mode for local testing.
export async function POST(req: NextRequest) {
  try {
    const secret = process.env.CRON_SECRET;
    if (secret && req.headers.get("x-cron-secret") !== secret) throw new CmsError(401, "invalid cron secret");
    return ok(await withService(async (s) => {
      const published = s.runScheduled();
      const outbox = await s.processOutbox();
      return { scheduledPublished: published, outbox };
    }));
  } catch (e) { return fail(e); }
}
