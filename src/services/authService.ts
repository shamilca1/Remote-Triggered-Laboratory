import type { ProfileUpdateInput, SignUpInput, User } from "@/types";

export interface AuthResult {
  ok: boolean;
  user?: User;
  error?: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = (await response.json().catch(() => null)) as T & { error?: string };
  if (!response.ok) throw new Error(body?.error ?? "Request failed.");
  return body;
}

export async function login(email: string, password: string, remember: boolean): Promise<AuthResult> {
  try {
    const result = await request<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, remember }),
    });
    return { ok: true, user: result.user };
  } catch (cause) {
    return { ok: false, error: cause instanceof Error ? cause.message : "Sign in failed." };
  }
}

export async function signUp(input: SignUpInput): Promise<AuthResult> {
  try {
    const result = await request<{ user: User }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { ok: true, user: result.user };
  } catch (cause) {
    return { ok: false, error: cause instanceof Error ? cause.message : "Sign up failed." };
  }
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const result = await request<{ user: User }>("/api/auth/me");
    return result.user;
  } catch {
    return null;
  }
}

export async function updateProfile(input: ProfileUpdateInput): Promise<AuthResult> {
  try {
    const result = await request<{ user: User }>("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
    return { ok: true, user: result.user };
  } catch (cause) {
    return { ok: false, error: cause instanceof Error ? cause.message : "Profile update failed." };
  }
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}
