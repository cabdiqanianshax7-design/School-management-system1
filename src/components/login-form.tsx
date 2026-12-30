"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { Button, Input, apiRequest, useToast } from "./ui-client";

const DEMO_ACCOUNTS = [
  { label: "Administrator", email: "admin@school.edu", password: "Admin@123" },
  { label: "Teacher", email: "teacher@school.edu", password: "Teacher@123" },
  { label: "Accountant", email: "accountant@school.edu", password: "Accountant@123" },
  { label: "Student", email: "student@school.edu", password: "Student@123" },
];

export function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const [identifier, setIdentifier] = useState("admin@school.edu");
  const [password, setPassword] = useState("Admin@123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ user?: { role?: string } }>("/api/auth/login", "POST", { identifier, password });
      toast.success("Welcome back!");
      router.push(res.user?.role === "STUDENT" ? "/my-results" : "/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <ShieldCheck className="h-3.5 w-3.5" /> Secure staff portal
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Sign in to your account</h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage students, classes, attendance, results, and fees in one place.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label-base">Username, email or admission number</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Student name, email or ADM-2601"
              required
              autoComplete="username"
              className="pl-9"
            />
          </div>
        </div>
        <div>
          <label className="label-base">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
              className="pl-9 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" loading={loading} className="w-full py-2.5">
          Sign in <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Demo accounts (click to fill)</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setIdentifier(acc.email);
                setPassword(acc.password);
              }}
              className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                identifier === acc.email
                  ? "border-brand-300 bg-brand-50 text-brand-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-brand-200"
              }`}
            >
              <p className="font-semibold">{acc.label}</p>
              <p className="mt-0.5 truncate text-[10px] text-slate-500">{acc.email}</p>
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          Students: sign in with your <strong>full name</strong>, <strong>email</strong>, or{" "}
          <strong>admission number</strong> and password <code>Student@123</code> to view only your own results.
        </p>
      </div>
    </div>
  );
}
