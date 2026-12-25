import { NextRequest, NextResponse } from "next/server";
import { COOKIE, withService } from "@/lib/http";
export async function POST(req: NextRequest) {
  // Always clear the cookie, even if persisting the logout fails.
  try { await withService((s) => s.logout(req.cookies.get(COOKIE)?.value)); }
  catch (e) { console.error(e); }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
