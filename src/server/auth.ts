import type { NextRequest } from "next/server";
import type { User } from "@/types";
import { getUserFromSession } from "./userStore";

export const AUTH_COOKIE = "rtl_session";

/** Resolves the opaque, HTTP-only session cookie to the current account. */
export function studentFromRequest(request: NextRequest): User | null {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  return token ? getUserFromSession(token) : null;
}
