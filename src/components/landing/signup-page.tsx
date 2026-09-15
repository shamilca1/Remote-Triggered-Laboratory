"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import type { UserRole } from "@/types";
import { LogoMark } from "@/components/layout/logo";

export function SignUpPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("STUDENT");
  const [organisation, setOrganisation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await signUp({
      name,
      email,
      password,
      role,
      ...(role === "STUDENT" ? { institution: organisation } : { company: organisation }),
    });
    if (!result.ok) {
      setError(result.error ?? "Could not create your account.");
      setSubmitting(false);
      return;
    }
    router.replace("/dashboard");
  };

  return (
    <main className="blueprint-grid min-h-dvh bg-slate-50 px-4 py-10 sm:py-16">
      <section className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.15)] sm:p-7">
        <Link href="/login" className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
          <LogoMark /> Remote triggered laboratory
        </Link>
        <h1 className="mt-7 text-2xl font-bold tracking-tight text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">Your email address is your permanent login ID.</p>

        <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)}>
          <div>
            <Label htmlFor="name">Full name</Label>
            <Input id="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
          </div>
          <div>
            <Label htmlFor="signup-email">Email address</Label>
            <Input id="signup-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          <div>
            <Label htmlFor="signup-password">Password</Label>
            <Input id="signup-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
            <p className="mt-1 text-xs text-slate-500">Use at least 8 characters.</p>
          </div>
          <div>
            <Label htmlFor="role">I am</Label>
            <Select id="role" className="w-full" value={role} onChange={(event) => { setRole(event.target.value as UserRole); setOrganisation(""); }}>
              <option value="STUDENT">A student</option>
              <option value="WORKING">Working</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="organisation">{role === "STUDENT" ? "Institution" : "Company name"}</Label>
            <Input id="organisation" autoComplete="organization" value={organisation} onChange={(event) => setOrganisation(event.target.value)} required />
          </div>
          {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <Button className="w-full" size="lg" type="submit" loading={submitting}>Create account</Button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account? <Link href="/login" className="font-medium text-blue-700 hover:text-blue-800">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
