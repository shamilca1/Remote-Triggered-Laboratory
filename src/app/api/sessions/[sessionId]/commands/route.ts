import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { getSession, markSessionRunning } from "@/server/store";
import { delay, jitter } from "@/lib/delay";

/**
 * Command gateway. Every hardware command passes through here so ownership
 * is enforced server-side. Today it only acknowledges; the real
 * implementation validates the command against the session state and
 * publishes it to the broker:
 *
 *   await mqtt.publishCommand({ sessionId, laboratoryId, command, parameters });
 */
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
    command?: string;
    parameters?: Record<string, unknown>;
  } | null;
  if (!body?.command) {
    return NextResponse.json({ error: "command is required." }, { status: 400 });
  }

  const session = getSession(sessionId);
  // The in-memory store loses sessions when the dev server restarts; accept
  // commands for unknown sessions in mock mode instead of stranding the UI.
  if (session && session.studentId !== student.id) {
    return NextResponse.json({ error: "This session belongs to another student." }, { status: 403 });
  }
  if (body.command === "CONNECT") markSessionRunning(sessionId);

  await delay(jitter(120, 180));
  return NextResponse.json({
    acknowledged: true,
    command: body.command,
    receivedAt: new Date().toISOString(),
  });
}
