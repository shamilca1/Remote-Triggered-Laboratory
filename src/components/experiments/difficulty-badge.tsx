import { Badge } from "@/components/ui/badge";
import type { Difficulty } from "@/types";

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const tone =
    difficulty === "Beginner" ? "green" : difficulty === "Intermediate" ? "blue" : "amber";
  return <Badge tone={tone}>{difficulty}</Badge>;
}
