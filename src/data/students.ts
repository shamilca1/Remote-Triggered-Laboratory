import type { User } from "@/types";

/**
 * Development-only account shown only to retain the prototype's seeded history.
 */
export const seedUsers: User[] = [
  {
    id: "EE22B014",
    name: "CA Shamil",
    email: "demo@remotelab.local",
    role: "STUDENT",
    institution: "Remote Lab demo institution",
  },
];

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
