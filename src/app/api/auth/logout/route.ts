import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/server/auth";
import { deleteSession } from "@/server/userStore";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  deleteSession(request.cookies.get(AUTH_COOKIE)?.value);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}
