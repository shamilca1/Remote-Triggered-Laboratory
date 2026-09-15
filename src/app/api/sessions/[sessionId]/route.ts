import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { getSession } from "@/server/store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  const student = studentFromRequest(request);
  if (!student) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { sessionId } = await context.params;
  const session = getSession(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }
  if (session.studentId !== student.id) {
    return NextResponse.json({ error: "This session belongs to another student." }, { status: 403 });
  }
  return NextResponse.json({ session });
}
