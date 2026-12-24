import { NextRequest } from "next/server";
import { authUser, fail, ok, withService } from "@/lib/http";
import { isDemoMode } from "@/lib/runtime";
import { publicUser } from "@/lib/service";
export async function GET(req: NextRequest) {
  try {
    return ok(await withService((s) => {
      const user = authUser(s, req);
      return { user: publicUser(user), demoMode: isDemoMode(), organizations: s.organizationsFor(user), projects: s.projectsFor(user) };
    }));
  } catch (e) { return fail(e); }
}
