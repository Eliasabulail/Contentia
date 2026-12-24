import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, sessionCookie, withService } from "@/lib/http";
const body = z.object({ email: z.string().email(), password: z.string().min(1) });
export async function POST(req: NextRequest) {
  try {
    const input = body.parse(await req.json());
    const r = await withService((s) => s.login(input.email, input.password));
    return sessionCookie(ok({ user: r.user }), r.token);
  } catch (e) { return fail(e); }
}
