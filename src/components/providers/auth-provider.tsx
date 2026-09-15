"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import * as authService from "@/services/authService";
import type { ProfileUpdateInput, SignUpInput, User } from "@/types";

interface AuthContextValue {
  student: User | null;
  ready: boolean;
  login: (email: string, password: string, remember: boolean) => Promise<{ ok: boolean; error?: string }>;
  signUp: (input: SignUpInput) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (input: ProfileUpdateInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [student, setStudent] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void authService.getCurrentUser().then((user) => {
      setStudent(user);
      setReady(true);
    });
  }, []);

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const result = await authService.login(email, password, remember);
    if (result.ok && result.user) setStudent(result.user);
    return { ok: result.ok, error: result.error };
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const result = await authService.signUp(input);
    if (result.ok && result.user) setStudent(result.user);
    return { ok: result.ok, error: result.error };
  }, []);

  const updateProfile = useCallback(async (input: ProfileUpdateInput) => {
    const result = await authService.updateProfile(input);
    if (result.ok && result.user) setStudent(result.user);
    return { ok: result.ok, error: result.error };
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setStudent(null);
    router.replace("/login");
  }, [router]);

  const value = useMemo(
    () => ({ student, ready, login, signUp, updateProfile, logout }),
    [student, ready, login, signUp, updateProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
