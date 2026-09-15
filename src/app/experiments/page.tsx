"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Search, SearchX } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { MachineGlyph } from "@/components/experiments/machine-glyph";
import { DifficultyBadge } from "@/components/experiments/difficulty-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import {
  difficulties,
  listExperiments,
  machineTypes,
} from "@/services/experimentService";
import { formatMinutes } from "@/lib/format";
import type { Difficulty, Experiment, MachineType } from "@/types";

function ExperimentCard({ experiment }: { experiment: Experiment }) {
  return (
    <Link
      href={`/experiments/${experiment.id}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >
      <div className="blueprint-grid-fine flex h-32 items-center justify-center border-b border-slate-100 bg-slate-50/40">
        <MachineGlyph
          type={experiment.machineType}
          className="h-20 w-28 text-slate-400 transition-colors group-hover:text-blue-700"
        />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {experiment.code}
        </p>
        <h2 className="mt-1 text-base font-semibold leading-snug text-slate-900">
          {experiment.name}
        </h2>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {experiment.summary}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <Badge tone="neutral">{experiment.machineType}</Badge>
          <DifficultyBadge difficulty={experiment.difficulty} />
          <span className="ml-auto flex items-center gap-1 text-xs text-slate-500">
            <Clock className="size-3.5" aria-hidden />
            {formatMinutes(experiment.durationMinutes)}
          </span>
        </div>
        <span className="mt-3 inline-flex items-center text-sm font-medium text-blue-700">
          View experiment
        </span>
      </div>
    </Link>
  );
}

export default function ExperimentsPage() {
  const [query, setQuery] = useState("");
  const [machineType, setMachineType] = useState<MachineType | "all">("all");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listExperiments({ query, machineType, difficulty }).then((results) => {
      if (!cancelled) {
        setExperiments(results);
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [query, machineType, difficulty]);

  const hasFilters = useMemo(
    () => query.trim().length > 0 || machineType !== "all" || difficulty !== "all",
    [query, machineType, difficulty]
  );

  return (
    <div className="min-h-dvh bg-slate-50/60">
      <AppHeader />
      <PageContainer className="py-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Experiments</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Choose an experiment to view its theory, connection diagram and procedure,
          then reserve a laboratory setup that supports it.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search experiments..."
              className="pl-9"
              aria-label="Search experiments"
            />
          </div>
          <Select
            value={machineType}
            onChange={(event) => setMachineType(event.target.value as MachineType | "all")}
            aria-label="Filter by machine type"
          >
            <option value="all">All machine types</option>
            {machineTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
          <Select
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as Difficulty | "all")}
            aria-label="Filter by difficulty"
          >
            <option value="all">All difficulty levels</option>
            {difficulties.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </Select>
        </div>

        {loaded && (
          <p className="mt-4 text-sm text-slate-500">
            {experiments.length} experiment{experiments.length === 1 ? "" : "s"}
            {hasFilters ? " match your filters" : " available"}
          </p>
        )}

        {loaded && experiments.length === 0 ? (
          <div className="mt-4 rounded-lg border border-slate-200 bg-white">
            <EmptyState
              icon={SearchX}
              title="No experiments match"
              description="Try a different search term or clear the filters to see the full library."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setMachineType("all");
                    setDifficulty("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {experiments.map((experiment) => (
              <ExperimentCard key={experiment.id} experiment={experiment} />
            ))}
          </div>
        )}
      </PageContainer>
    </div>
  );
}
