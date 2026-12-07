import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { addClient } from "@/services/mqttServer";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  // The middleware skips /api, so the feed checks the session itself.
  if (!studentFromRequest(request)) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const encoder = new TextEncoder();

  let removeClient: (() => void) | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const sendMessage = (message: string) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(message)}\n\n`)
        );
      };

      // Register this browser as a client
      removeClient = addClient(sendMessage);

      // Tell the browser that the connection is alive
      controller.enqueue(encoder.encode(": connected\n\n"));
    },

    cancel() {
      // Browser disconnected
      removeClient?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}