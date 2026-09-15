"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  ListChecks,
  Play,
  SearchX,
  Wrench,
} from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { MachineGlyph } from "@/components/experiments/machine-glyph";
import { DifficultyBadge } from "@/components/experiments/difficulty-badge";
import { LaboratorySelector } from "@/components/laboratory/laboratory-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getExperimentById } from "@/data/experiments";
import { formatMinutes } from "@/lib/format";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-base font-semibold tracking-tight text-slate-900">{children}</h2>
  );
}

export default function ExperimentDetailsPage() {
  const params = useParams<{ experimentId: string }>();
  const experiment = useMemo(
    () => getExperimentById(params.experimentId),
    [params.experimentId]
  );
  const [selectorOpen, setSelectorOpen] = useState(false);

  if (!experiment) {
    return (
      <div className="min-h-dvh bg-slate-50/60">
        <AppHeader />
        <PageContainer className="py-12">
          <Card>
            <EmptyState
              icon={SearchX}
              title="Experiment not found"
              description="This experiment does not exist in the library. It may have been renamed or removed."
              action={
                <Link href="/experiments">
                  <Button size="sm">Back to experiments</Button>
                </Link>
              }
            />
          </Card>
        </PageContainer>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50/60">
      <AppHeader />
      <PageContainer className="py-8">
        <Link
          href="/experiments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All experiments
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-slate-400">
              {experiment.code}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {experiment.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{experiment.machineType}</Badge>
              <DifficultyBadge difficulty={experiment.difficulty} />
              <span className="flex items-center gap-1 text-sm text-slate-500">
                <Clock className="size-4" aria-hidden />
                About {formatMinutes(experiment.durationMinutes)}
              </span>
            </div>
          </div>
          <Button size="lg" onClick={() => setSelectorOpen(true)} className="print-hide">
            <Play className="size-4" aria-hidden />
            Start experiment
          </Button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-6">
            <Card>
              <CardContent className="py-5">
                <SectionTitle>Description</SectionTitle>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {experiment.description}
                </p>
                <h3 className="mt-6 text-sm font-semibold text-slate-900">Objectives</h3>
                <ol className="mt-2 space-y-1.5">
                  {experiment.objectives.map((objective, index) => (
                    <li key={objective} className="flex gap-2.5 text-sm text-slate-600">
                      <span className="font-mono text-xs font-medium text-blue-700">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="leading-relaxed">{objective}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="py-5">
                <SectionTitle>Theory</SectionTitle>
                <div className="mt-2 space-y-3">
                  {experiment.theory.map((paragraph) => (
                    <p key={paragraph} className="text-sm leading-relaxed text-slate-600">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="py-5">
                <SectionTitle>Circuit and connection diagram</SectionTitle>
                <div className="blueprint-grid-fine mt-3 flex h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/50">
                  <MachineGlyph type={experiment.machineType} className="h-24 w-32" />
                  <p className="px-6 text-center text-xs text-slate-400">
                    Experiment-specific schematic pending — place the drawing at{" "}
                    <span className="font-mono">{`public${experiment.diagramUrl}`}</span>
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="py-5">
                <SectionTitle>Step-by-step procedure</SectionTitle>
                <ol className="mt-3 space-y-0">
                  {experiment.procedure.map((step, index) => (
                    <li
                      key={step}
                      className="flex gap-3.5 border-l-2 border-slate-200 pb-4 pl-4 last:pb-0"
                    >
                      <span className="-ml-[25px] mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white font-mono text-[10px] font-semibold text-slate-600">
                        {index + 1}
                      </span>
                      <span className="text-sm leading-relaxed text-slate-600">{step}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <Card className="border-amber-200">
              <CardHeader className="flex items-center gap-2 border-amber-100 bg-amber-50/60">
                <AlertTriangle className="size-4 text-amber-600" aria-hidden />
                <CardTitle className="text-amber-900">Safety instructions</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {experiment.safety.map((rule) => (
                    <li key={rule} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
                      <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-amber-500" />
                      {rule}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <Card>
              <CardHeader className="flex items-center gap-2">
                <Wrench className="size-4 text-slate-400" aria-hidden />
                <CardTitle>Required equipment</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {experiment.equipment.map((item) => (
                    <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-slate-600">
                      <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-slate-300" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex items-center gap-2">
                <ListChecks className="size-4 text-slate-400" aria-hidden />
                <CardTitle>What you will record</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5">
                  {experiment.measurands.map((measurand) => (
                    <li
                      key={measurand.key}
                      className="flex items-center justify-between text-sm text-slate-600"
                    >
                      {measurand.label}
                      <span className="font-mono text-xs text-slate-400">{measurand.unit}</span>
                    </li>
                  ))}
                </ul>
                <Button className="mt-4 w-full print-hide" onClick={() => setSelectorOpen(true)}>
                  <Play className="size-4" aria-hidden />
                  Start experiment
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </PageContainer>

      <LaboratorySelector
        experiment={experiment}
        open={selectorOpen}
        onClose={() => setSelectorOpen(false)}
      />
    </div>
  );
}
