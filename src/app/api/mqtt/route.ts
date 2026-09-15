import { addClient } from "@/services/mqttServer";

export async function GET() {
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