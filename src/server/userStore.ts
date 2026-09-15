import "server-only";

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { seedUsers } from "@/data/students";
import type { ProfileUpdateInput, SignUpInput, User } from "@/types";

interface StoredUser extends User {
  passwordHash: string;
}

interface UserStore {
  usersById: Map<string, StoredUser>;
  userIdByEmail: Map<string, string>;
  sessions: Map<string, string>;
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
  return { usersById, userIdByEmail, sessions: new Map() };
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

export function createSession(userId: string): string {
  const token = randomBytes(32).toString("base64url");
  store().sessions.set(token, userId);
  return token;
}

export function getUserFromSession(token: string): User | null {
  const userId = store().sessions.get(token);
  const user = userId ? store().usersById.get(userId) : undefined;
  return user ? publicUser(user) : null;
}

export function deleteSession(token: string | undefined): void {
  if (token) store().sessions.delete(token);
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
