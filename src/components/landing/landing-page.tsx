"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Cpu, FileText } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { LogoMark } from "@/components/layout/logo";

const highlights = [
  {
    icon: Cpu,
    title: "Real equipment",
    text: "Experiments run on physical machines wired to ESP32 laboratory controllers — not simulations.",
  },
  {
    icon: Activity,
    title: "Live measurements",
    text: "Voltage, current, speed and torque stream back to your control panel as the machine runs.",
  },
  {
    icon: FileText,
    title: "Recorded results",
    text: "Readings, characteristic curves and reports are saved to your experiment history.",
  },
];

/** Faint schematic of a motor test bench — the hero illustration. */
function BenchSchematic() {
  return (
    <svg
      viewBox="0 0 520 360"
      className="pointer-events-none absolute -right-16 top-1/2 hidden w-[520px] -translate-y-1/2 text-blue-700/[0.16] lg:block"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden
    >
      {/* machine body */}
      <circle cx="180" cy="190" r="72" />
      <circle cx="180" cy="190" r="40" />
      <circle cx="180" cy="190" r="10" />
      <path d="M180 106v-20M180 274v20M96 190H70M264 190h30" />
      {/* base */}
      <path d="M110 268h140l14 24H96z" />
      <path d="M80 292h340" strokeWidth="2" />
      {/* coupling + brake drum */}
      <path d="M294 178h30v24h-30z" />
      <circle cx="374" cy="190" r="46" />
      <circle cx="374" cy="190" r="8" />
      <path d="M374 144v-16M330 236l-10 12M418 236l10 12" />
      {/* meter */}
      <circle cx="430" cy="70" r="34" />
      <path d="M430 70l20-16" strokeWidth="2" />
      <path d="M404 88a34 34 0 0 1 0-36" strokeDasharray="3 6" />
      {/* wiring back to panel */}
      <path d="M180 86V46h216v-10" strokeDasharray="4 5" />
      <path d="M430 104v22" strokeDasharray="4 5" />
      <rect x="60" y="20" width="52" height="34" rx="3" />
      <path d="M70 32h32M70 42h20" />
      <path d="M112 37h68v49" strokeDasharray="4 5" />
    </svg>
  );
}

export function LandingPage() {
  const router = useRouter();
  const { student, ready, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && student) router.replace("/dashboard");
  }, [ready, student, router]);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }
    setSubmitting(true);
    const result = await login(email, password, remember);
    if (!result.ok) {
      setError(result.error ?? "Sign in failed.");
      setSubmitting(false);
      return;
    }
    const from = new URLSearchParams(window.location.search).get("from");
    router.replace(from && from.startsWith("/") ? from : "/dashboard");
  };

  return (
    <div className="blueprint-grid relative min-h-dvh overflow-hidden bg-white">
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <span className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-sm font-semibold text-slate-900">
            Remote triggered laboratory
          </span>
        </span>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pb-16 pt-8 sm:px-6 lg:min-h-[calc(100dvh-8rem)] lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:pt-0">
        <section className="relative">
          <BenchSchematic />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-700">
            Department of electrical engineering
          </p>
          <h1 className="mt-3 max-w-xl text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
            The machines lab, from wherever you are.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600">
            Perform electrical engineering experiments remotely on real laboratory
            equipment. Reserve a setup, switch supplies, read live instruments and
            record your results — the machine runs in the lab, you run the machine.
          </p>

          <ul className="mt-10 max-w-lg space-y-5">
            {highlights.map((item) => (
              <li key={item.title} className="flex gap-3.5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-blue-100 bg-blue-50">
                  <item.icon className="size-4.5 text-blue-700" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="w-full max-w-md justify-self-center lg:justify-self-end">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.15)] sm:p-7">
            <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>
            <p className="mt-1 text-sm text-slate-500">
              Use your email address to access the laboratory.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && void handleSubmit()}
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && void handleSubmit()}
                />
              </div>

              {error && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    className="size-4 rounded border-slate-300 accent-blue-700"
                  />
                  Remember me
                </label>
                <span className="text-sm text-slate-400">Forgot password?</span>
              </div>

              <Button
                className="w-full"
                size="lg"
                loading={submitting}
                onClick={() => void handleSubmit()}
              >
                Sign in
              </Button>

              <p className="text-center text-sm text-slate-600">
                New to Remote Lab?{" "}
                <Link href="/signup" className="font-medium text-blue-700 hover:text-blue-800">
                  Create an account
                </Link>
              </p>
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            Runs on the campus network · MQTT · ESP32 laboratory controllers
          </p>
        </section>
      </main>
    </div>
  );
}
