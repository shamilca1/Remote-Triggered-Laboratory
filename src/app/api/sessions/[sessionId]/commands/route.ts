import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { getSession, markSessionRunning } from "@/server/store";
import { delay, jitter } from "@/lib/delay";
import {
  getHardwarePresence,
  hardwareLabId,
  publishMainSupplyCommand,
} from "@/services/mqttServer";

/**
 * Command gateway. Only Main Supply on the ESP32 test rig is connected to
 * real hardware: it publishes plain ON/OFF to the ESP32 LED-test topic.
 * Every other control, and every control on the simulated setups, stays
 * mocked.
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
  const isMainSupplyCommand =
    body.command === "SET_SWITCH" && body.parameters?.control === "main_supply";

  if (session && session.studentId !== student.id) {
    return NextResponse.json({ error: "This session belongs to another student." }, { status: 403 });
  }

  // A server-unknown session (e.g. after a restart) has no trusted lab, so it
  // can never be routed to hardware.
  if (isMainSupplyCommand && !session) {
    return NextResponse.json(
      { error: "Session not found on the server. Reopen the experiment before controlling hardware." },
      { status: 404 }
    );
  }

  // The lab comes from the server's own session record, never from the client.
  if (isMainSupplyCommand && session && session.laboratoryId === hardwareLabId()) {
    if (session.status !== "RUNNING") {
      return NextResponse.json(
        { error: "The experiment session is not running; hardware control is blocked." },
        { status: 409 }
      );
    }

    const state = body.parameters?.state;
    if (typeof state !== "boolean") {
      return NextResponse.json(
        { error: "Main Supply state must be true (ON) or false (OFF)." },
        { status: 400 }
      );
    }

    if (!getHardwarePresence().online) {
      return NextResponse.json(
        { error: "The ESP32 is offline, so the command was not sent. Check its power and Wi-Fi." },
        { status: 503 }
      );
    }

    try {
      await publishMainSupplyCommand(state);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "MQTT publish failed.";
      console.error("[MQTT] Main Supply command failed:", message);
      return NextResponse.json(
        { error: `Could not send command to the ESP32: ${message}` },
        { status: 503 }
      );
    }

    return NextResponse.json({
      acknowledged: true,
      command: body.command,
      control: "main_supply",
      state,
      deviceConfirmation: false,
      receivedAt: new Date().toISOString(),
    });
  }

  if (body.command === "CONNECT") markSessionRunning(sessionId);
  await delay(jitter(120, 180));
  return NextResponse.json({
    acknowledged: true,
    command: body.command,
    receivedAt: new Date().toISOString(),
  });
}
