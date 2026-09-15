import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/server/auth";
import { authenticate, createSession } from "@/server/userStore";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
    remember?: boolean;
  } | null;
  if (!body?.email || !body.password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }
  const user = authenticate(body.email, body.password);
  if (!user) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  const response = NextResponse.json({ user });
  response.cookies.set(AUTH_COOKIE, createSession(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(body.remember !== false ? { maxAge: 60 * 60 * 24 * 7 } : {}),
  });
  return response;
}
