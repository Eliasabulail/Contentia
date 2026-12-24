import { NextRequest } from "next/server";
import { z } from "zod";
import { authUser, fail, ok, withService } from "@/lib/http";
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params; return ok(await withService((s) => s.members(authUser(s, req), id))); }
  catch (e) { return fail(e); }
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const { id } = await ctx.params;
    const input = z.object({ email: z.string().email(), role: z.enum(["admin","developer","editor","publisher","viewer"]) }).parse(await req.json());
    return ok(await withService((s) => s.addMember(authUser(s, req), id, input.email, input.role)), 201); }
  catch (e) { return fail(e); }
}
