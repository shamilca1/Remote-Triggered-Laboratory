import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { endSession, getSession } from "@/server/store";
import type { ExperimentReading, ExperimentResultSummary } from "@/types";
import { delay, jitter } from "@/lib/delay";

/** Ends the session, stores readings/results and releases the laboratory. */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  const student = studentFromRequest(request);
  if (!student) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { sessionId } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    readings?: ExperimentReading[];
    results?: ExperimentResultSummary[];
    cancelled?: boolean;
  } | null;

  const existing = getSession(sessionId);
  if (existing && existing.studentId !== student.id) {
    return NextResponse.json({ error: "This session belongs to another student." }, { status: 403 });
  }
  await delay(jitter(250, 300));
  const session = endSession(sessionId, {
    readings: body?.readings ?? [],
    results: body?.results,
    cancelled: body?.cancelled,
  });
  if (!session) {
    // Session unknown to this server instance (dev restart). The client keeps
    // its own record; report success so the flow completes.
    return NextResponse.json({ session: null });
  }
  return NextResponse.json({ session });
}
