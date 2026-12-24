import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function POST(req: NextRequest) {
  try {
    const { name } = z.object({ name: z.string().min(1).max(80) }).parse(await req.json());
    return ok(await withService((s) => s.createOrganization(authUser(s, req), name)), 201);
  } catch (e) { return fail(e); }
}
