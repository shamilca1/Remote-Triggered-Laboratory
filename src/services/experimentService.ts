import { experiments, getExperimentById } from "@/data/experiments";
import type { Difficulty, Experiment, MachineType } from "@/types";

/**
 * Experiments are static catalogue data today; the async signatures are kept
 * so a database-backed implementation slots in without touching callers.
 */
export interface ExperimentFilters {
  query?: string;
  machineType?: MachineType | "all";
  difficulty?: Difficulty | "all";
}

export async function listExperiments(filters: ExperimentFilters = {}): Promise<Experiment[]> {
  const query = filters.query?.trim().toLowerCase() ?? "";
  return experiments.filter((experiment) => {
    if (
      filters.machineType &&
      filters.machineType !== "all" &&
      experiment.machineType !== filters.machineType
    ) {
      return false;
    }
    if (
      filters.difficulty &&
      filters.difficulty !== "all" &&
      experiment.difficulty !== filters.difficulty
    ) {
      return false;
    }
    if (query.length > 0) {
      const haystack = `${experiment.name} ${experiment.summary} ${experiment.machineType} ${experiment.code}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export async function getExperiment(id: string): Promise<Experiment | undefined> {
  return getExperimentById(id);
}

export const machineTypes: MachineType[] = ["DC machine", "Induction machine", "Transformer"];
export const difficulties: Difficulty[] = ["Beginner", "Intermediate", "Advanced"];
