import { NextRequest, NextResponse } from "next/server";
import { studentFromRequest } from "@/server/auth";
import { reserveLaboratory } from "@/server/store";
import { delay, jitter } from "@/lib/delay";

/** Reserve a laboratory and create an experiment session (atomic, server-side). */
export async function POST(request: NextRequest) {
  const user = studentFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    experimentId?: string;
    laboratoryId?: string;
  } | null;
  if (!body?.experimentId || !body.laboratoryId) {
    return NextResponse.json({ error: "experimentId and laboratoryId are required." }, { status: 400 });
  }
  await delay(jitter(400, 400));
  const result = reserveLaboratory(user.id, body.experimentId, body.laboratoryId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.code });
  }
  return NextResponse.json({ session: result.session }, { status: 201 });
}
