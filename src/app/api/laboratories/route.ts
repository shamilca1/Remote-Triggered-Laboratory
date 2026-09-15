import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { getLabsWithStatus } from "@/server/store";
import { delay, jitter } from "@/lib/delay";

/**
 * Laboratory availability is answered only by the server. Later this reads
 * a database kept current by MQTT status/presence topics.
 */
export async function GET(request: NextRequest) {
  if (!studentFromRequest(request)) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const experimentId = request.nextUrl.searchParams.get("experimentId") ?? undefined;
  await delay(jitter(300, 350));
  return NextResponse.json({ laboratories: getLabsWithStatus(experimentId) });
}
