import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  const user = studentFromRequest(request);
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}
