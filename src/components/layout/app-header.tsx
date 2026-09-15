"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { Wordmark } from "./logo";
import { PageContainer } from "./page-container";
import { initialsOf } from "@/data/students";
import { cn } from "@/lib/cn";

const navigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/experiments", label: "Experiments" },
  { href: "/profile", label: "Profile" },
];

export function AppHeader() {
  const pathname = usePathname();
  const { student, logout } = useAuth();

  return (
    <header className="print-hide sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <PageContainer className="flex h-14 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/dashboard"
            className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Wordmark />
          </Link>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
            {navigation.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700",
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {student && (
            <Link
              href="/profile"
              className="flex items-center gap-2.5 rounded-md px-1.5 py-1 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                {initialsOf(student.name)}
              </span>
              <span className="hidden text-left md:block">
                <span className="block text-sm font-medium leading-tight text-slate-900">
                  {student.name}
                </span>
                <span className="block font-mono text-[11px] leading-tight text-slate-500">
                  {student.email}
                </span>
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <LogOut className="size-4" aria-hidden />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </PageContainer>

      <nav
        className="flex items-center gap-1 border-t border-slate-100 px-4 py-1.5 sm:hidden"
        aria-label="Main mobile"
      >
        {navigation.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium",
                active ? "bg-blue-50 text-blue-700" : "text-slate-600"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
