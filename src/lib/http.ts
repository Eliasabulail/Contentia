import { NextRequest, NextResponse } from "next/server";
import { CmsError } from "./core";
import { getService } from "./runtime";
import type { CmsService } from "./service";
import type { User } from "./core";

export const COOKIE = "contentia_session";
export function ok(data: unknown, status = 200) { return NextResponse.json(data, { status }); }
export function fail(e: unknown) {
  if (e instanceof CmsError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: "internal error" }, { status: 500 });
}
export async function withService<T>(fn: (s: CmsService) => Promise<T> | T): Promise<T> {
  const s = await getService();
  const result = await fn(s);
  await s.persist();
  return result;
}
export function authUser(s: CmsService, req: NextRequest): User {
  return s.userForToken(req.cookies.get(COOKIE)?.value);
}
export function sessionCookie(res: NextResponse, token: string) {
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 86400, secure: process.env.NODE_ENV === "production" });
  return res;
}
