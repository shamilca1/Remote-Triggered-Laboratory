import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { updateUser } from "@/server/userStore";
import type { ProfileUpdateInput } from "@/types";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest) {
  const user = studentFromRequest(request);
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as ProfileUpdateInput | null;
  if (!body) return NextResponse.json({ error: "Profile details are required." }, { status: 400 });
  const result = updateUser(user.id, body);
  if (!result.user) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ user: result.user });
}
