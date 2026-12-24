import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, sessionCookie, withService } from "@/lib/http";
const body = z.object({ email: z.string().email(), name: z.string().min(1).max(80), password: z.string().min(8) });
export async function POST(req: NextRequest) {
  try {
    const input = body.parse(await req.json());
    const r = await withService((s) => {
      const auth = s.signup(input.email, input.name, input.password);
      const user = s.userForToken(auth.token);
      const org = s.createOrganization(user, `${input.name}'s workspace`);
      const project = s.createProject(user, org.id, "My Website");
      s.createDocumentType(user, project.id, { name: "article", title: "Article", fields: [
        { name: "title", title: "Title", type: "text", required: true, localized: true },
        { name: "slug", title: "Slug", type: "slug", required: true },
        { name: "body", title: "Body", type: "richText", localized: true },
      ]});
      return auth;
    });
    return sessionCookie(ok({ user: r.user }, 201), r.token);
  } catch (e) { return fail(e); }
}
