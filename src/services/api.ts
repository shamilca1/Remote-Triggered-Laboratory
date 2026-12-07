export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let redirectingToLogin = false;

/**
 * Logins live in server memory, so a server restart (or a new deploy) makes
 * an existing cookie stale: pages still open but every API call returns 401.
 * Clear the cookie and send the user to sign in, then back to this page.
 */
function handleExpiredLogin(): void {
  if (typeof window === "undefined" || redirectingToLogin) return;
  redirectingToLogin = true;
  const from = window.location.pathname;
  void fetch("/api/auth/logout", { method: "POST" })
    .catch(() => undefined)
    .finally(() => {
      window.location.href = `/login?from=${encodeURIComponent(from)}`;
    });
}

async function parseError(response: Response): Promise<never> {
  if (response.status === 401) handleExpiredLogin();
  let message = `Request failed (${response.status}).`;
  try {
    const body = (await response.json()) as { error?: string };
    if (body?.error) message = body.error;
  } catch {
    // keep default message
  }
  throw new ApiError(message, response.status);
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) await parseError(response);
  return (await response.json()) as T;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) await parseError(response);
  return (await response.json()) as T;
}
