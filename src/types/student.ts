export type UserRole = "STUDENT" | "WORKING";

/** Public account information. Passwords never leave the server. */
export interface User {
  id: string;
  name: string;
  /** Immutable login identifier. */
  email: string;
  role: UserRole;
  institution?: string;
  company?: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  institution?: string;
  company?: string;
}

export interface ProfileUpdateInput {
  name: string;
  role: UserRole;
  institution?: string;
  company?: string;
  password?: string;
}
