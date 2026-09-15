"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FlaskConical, LogOut, XCircle } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { PageContainer } from "@/components/layout/page-container";
import { useAuth } from "@/components/providers/auth-provider";
import { HistoryTable } from "@/components/dashboard/history-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { initialsOf } from "@/data/students";
import { listHistory } from "@/services/sessionService";
import type { ExperimentSession, UserRole } from "@/types";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="text-right text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function CountCard({
  icon: Icon,
  label,
  value,
  tone = "neutral",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  tone?: "neutral" | "positive" | "muted";
}) {
  const iconTone =
    tone === "positive"
      ? "text-emerald-600"
      : tone === "muted"
        ? "text-slate-400"
        : "text-slate-500";
  return (
    <Card>
      <CardContent className="flex items-start gap-3.5 py-4">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
          <Icon className={`size-4.5 ${iconTone}`} />
        </span>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ProfilePage() {
  const { student, ready, logout, updateProfile } = useAuth();
  const [sessions, setSessions] = useState<ExperimentSession[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("STUDENT");
  const [organisation, setOrganisation] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!ready || !student) return;
    let alive = true;
    void listHistory(student.id).then((history) => {
      if (alive) setSessions(history);
    });
    return () => {
      alive = false;
    };
  }, [ready, student]);

  useEffect(() => {
    if (!student) return;
    setName(student.name);
    setRole(student.role);
    setOrganisation(student.role === "STUDENT" ? student.institution ?? "" : student.company ?? "");
  }, [student]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileError(null);
    setSaving(true);
    const result = await updateProfile({
      name,
      role,
      ...(role === "STUDENT" ? { institution: organisation } : { company: organisation }),
      ...(newPassword ? { password: newPassword } : {}),
    });
    setSaving(false);
    if (!result.ok) {
      setProfileError(result.error ?? "Could not update your profile.");
      return;
    }
    setNewPassword("");
    setEditing(false);
  };

  const counts = useMemo(() => {
    const list = sessions ?? [];
    return {
      total: list.length,
      completed: list.filter((s) => s.status === "COMPLETED").length,
      cancelled: list.filter((s) => s.status === "CANCELLED").length,
    };
  }, [sessions]);

  if (!ready || !student) {
    return (
      <div className="min-h-dvh bg-white">
        <AppHeader />
        <PageContainer className="py-8">
          <Skeleton className="h-56 w-full" />
        </PageContainer>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-white">
      <AppHeader />
      <PageContainer className="py-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your account details and complete laboratory record.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Identity */}
          <Card className="lg:col-span-1 lg:self-start">
            <CardContent className="pt-5">
              <div className="flex items-center gap-4">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-blue-700 text-lg font-semibold text-white">
                  {initialsOf(student.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">
                    {student.name}
                  </p>
                  <p className="text-sm text-slate-500">{student.email}</p>
                </div>
              </div>
              {editing ? (
                <form className="mt-5 space-y-4 border-t border-slate-100 pt-5" onSubmit={(event) => void saveProfile(event)}>
                  <div>
                    <Label htmlFor="profile-name">Full name</Label>
                    <Input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} required />
                  </div>
                  <div>
                    <Label htmlFor="profile-email">Email address</Label>
                    <Input id="profile-email" value={student.email} disabled />
                    <p className="mt-1 text-xs text-slate-500">Email is your login ID and cannot be changed.</p>
                  </div>
                  <div>
                    <Label htmlFor="profile-role">I am</Label>
                    <Select id="profile-role" className="w-full" value={role} onChange={(event) => { setRole(event.target.value as UserRole); setOrganisation(""); }}>
                      <option value="STUDENT">A student</option>
                      <option value="WORKING">Working</option>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="profile-organisation">{role === "STUDENT" ? "Institution" : "Company name"}</Label>
                    <Input id="profile-organisation" value={organisation} onChange={(event) => setOrganisation(event.target.value)} required />
                  </div>
                  <div>
                    <Label htmlFor="profile-password">New password <span className="font-normal text-slate-500">(optional)</span></Label>
                    <Input id="profile-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                  </div>
                  {profileError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{profileError}</p>}
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" loading={saving}>Save changes</Button>
                    <Button type="button" size="sm" variant="secondary" disabled={saving} onClick={() => { setEditing(false); setProfileError(null); }}>Cancel</Button>
                  </div>
                </form>
              ) : (
                <>
                  <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
                    <InfoRow label="Account type" value={student.role === "STUDENT" ? "Student" : "Working"} />
                    <InfoRow label={student.role === "STUDENT" ? "Institution" : "Company"} value={student.role === "STUDENT" ? student.institution ?? "—" : student.company ?? "—"} />
                    <InfoRow label="Email" value={student.email} />
                  </dl>
                  <Button variant="secondary" className="mt-5 w-full" onClick={() => setEditing(true)}>Edit profile</Button>
                </>
              )}
              <Button
                variant="secondary"
                className="mt-5 w-full"
                onClick={() => void logout()}
              >
                <LogOut className="size-4" aria-hidden />
                Log out
              </Button>
            </CardContent>
          </Card>

          {/* Stats + history */}
          <div className="lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-3">
              <CountCard icon={FlaskConical} label="Total sessions" value={counts.total} />
              <CountCard
                icon={CheckCircle2}
                label="Completed"
                value={counts.completed}
                tone="positive"
              />
              <CountCard
                icon={XCircle}
                label="Cancelled"
                value={counts.cancelled}
                tone="muted"
              />
            </div>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Session history</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {sessions === null ? (
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (
                  <HistoryTable sessions={sessions} />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
