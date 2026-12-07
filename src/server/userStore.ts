import "server-only";

import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { seedUsers } from "@/data/students";
import type { ProfileUpdateInput, SignUpInput, User } from "@/types";

interface StoredUser extends User {
  passwordHash: string;
}

interface UserStore {
  usersById: Map<string, StoredUser>;
  userIdByEmail: Map<string, string>;
  revokedSessions: Set<string>;
}

const globalRef = globalThis as typeof globalThis & { __rtlUsers?: UserStore };

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashPassword(password: string, salt = randomBytes(16).toString("hex")): string {
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function passwordMatches(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

function publicUser(user: StoredUser): User {
  const { passwordHash: _passwordHash, ...publicFields } = user;
  return publicFields;
}

function createStore(): UserStore {
  const usersById = new Map<string, StoredUser>();
  const userIdByEmail = new Map<string, string>();
  for (const user of seedUsers) {
    const stored: StoredUser = { ...user, passwordHash: hashPassword("demo1234") };
    usersById.set(stored.id, stored);
    userIdByEmail.set(normaliseEmail(stored.email), stored.id);
  }
  return { usersById, userIdByEmail, revokedSessions: new Set() };
}

function store(): UserStore {
  if (!globalRef.__rtlUsers) globalRef.__rtlUsers = createStore();
  return globalRef.__rtlUsers;
}

export function createUser(input: SignUpInput): { user?: User; error?: string } {
  const email = normaliseEmail(input.email);
  const name = input.name.trim();
  const organisation = input.role === "STUDENT" ? input.institution?.trim() : input.company?.trim();
  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid name and email address." };
  if (input.password.length < 8) return { error: "Password must contain at least 8 characters." };
  if (!organisation) return { error: input.role === "STUDENT" ? "Enter your institution." : "Enter your company name." };
  const current = store();
  if (current.userIdByEmail.has(email)) return { error: "An account already exists for this email address." };
  const user: StoredUser = {
    id: `usr_${randomUUID()}`,
    name,
    email,
    role: input.role,
    ...(input.role === "STUDENT" ? { institution: organisation } : { company: organisation }),
    passwordHash: hashPassword(input.password),
  };
  current.usersById.set(user.id, user);
  current.userIdByEmail.set(email, user.id);
  return { user: publicUser(user) };
}

export function authenticate(email: string, password: string): User | null {
  const current = store();
  const userId = current.userIdByEmail.get(normaliseEmail(email));
  const user = userId ? current.usersById.get(userId) : undefined;
  return user && passwordMatches(password, user.passwordHash) ? publicUser(user) : null;
}

// Login tokens are signed (HMAC-SHA256 with SESSION_SECRET) rather than kept
// in a server-side table, so a login survives a server restart, a redeploy,
// or the host putting the app to sleep. Format: <userId b64url>.<expiry ms>.<sig>
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const globalSecret = globalThis as typeof globalThis & { __rtlSessionSecret?: string };

function sessionSecret(): string {
  const configured = process.env.SESSION_SECRET;
  if (configured && configured.length >= 16) return configured;
  if (!globalSecret.__rtlSessionSecret) {
    if (process.env.NODE_ENV === "production") {
      // Without a fixed secret every restart signs everyone out.
      console.error("[auth] SESSION_SECRET is not set (min 16 chars); logins will reset on every restart.");
      globalSecret.__rtlSessionSecret = randomBytes(32).toString("hex");
    } else {
      globalSecret.__rtlSessionSecret = "rtl-development-only-session-secret";
    }
  }
  return globalSecret.__rtlSessionSecret;
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function createSession(userId: string): string {
  const expires = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${Buffer.from(userId).toString("base64url")}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function getUserFromSession(token: string): User | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [encodedId, expires, signature] = parts;
  const expected = Buffer.from(sign(`${encodedId}.${expires}`));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  if (!(Number(expires) > Date.now())) return null;
  if (store().revokedSessions.has(token)) return null;
  const userId = Buffer.from(encodedId, "base64url").toString();
  const user = store().usersById.get(userId);
  return user ? publicUser(user) : null;
}

/** Logout: the browser cookie is cleared too; this blocks reuse of a copied token until restart. */
export function deleteSession(token: string | undefined): void {
  if (token) store().revokedSessions.add(token);
}

export function updateUser(userId: string, input: ProfileUpdateInput): { user?: User; error?: string } {
  const user = store().usersById.get(userId);
  const name = input.name.trim();
  const organisation = input.role === "STUDENT" ? input.institution?.trim() : input.company?.trim();
  if (!user) return { error: "Account not found." };
  if (!name || !organisation) return { error: "Complete all required profile fields." };
  if (input.password && input.password.length < 8) return { error: "Password must contain at least 8 characters." };
  user.name = name;
  user.role = input.role;
  user.institution = input.role === "STUDENT" ? organisation : undefined;
  user.company = input.role === "WORKING" ? organisation : undefined;
  if (input.password) user.passwordHash = hashPassword(input.password);
  return { user: publicUser(user) };
}
