import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/server/auth";
import { createSession, createUser } from "@/server/userStore";
import type { SignUpInput } from "@/types";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as SignUpInput | null;
  if (!body) return NextResponse.json({ error: "Account details are required." }, { status: 400 });
  const result = createUser(body);
  if (!result.user) return NextResponse.json({ error: result.error }, { status: 400 });
  const response = NextResponse.json({ user: result.user }, { status: 201 });
  response.cookies.set(AUTH_COOKIE, createSession(result.user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
