"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { AuthCard } from "@/components/forms/auth-card";
import { areas } from "@/components/layout/nav";
import { Messages } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formValues, post } from "@/lib/api";
import { useAction } from "@/lib/hooks";
import type { SessionUser } from "@/lib/types";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const action = useAction();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = formValues(e.currentTarget);
    action.run(async () => {
      const user = await post<SessionUser>("/auth/login", body);
      // Full page load on purpose: it drops anything held for the old session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`${areas[user.role]}/dashboard`);
    });
  }

  return (
    <AuthCard title="Welcome back" description="Sign in to your account to continue.">
      <form method="post" onSubmit={handleSubmit} className="space-y-5">
        <Messages error={action.error} />
        <div className="space-y-2">
          <Label htmlFor="email" className="text-[13px] font-medium text-slate-700">
            Email
          </Label>
          <div className="group relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-teal-700"
            />
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="name@clinic.com"
              autoComplete="email"
              className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-base text-slate-900 shadow-xs transition-all placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-teal-600 focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-teal-600/15 md:text-sm"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-[13px] font-medium text-slate-700">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-[13px] font-medium text-teal-700 underline-offset-4 transition-colors hover:text-teal-800 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="group relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-teal-700"
            />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 pr-11 text-base text-slate-900 shadow-xs transition-all placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-teal-600 focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-teal-600/15 md:text-sm"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-xl text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
            >
              {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
        <Button
          type="submit"
          className="h-11 w-full cursor-pointer rounded-xl bg-[#0D5C5E] text-sm font-medium text-white shadow-sm shadow-teal-950/15 transition-all hover:bg-[#0A484A] focus-visible:border-teal-700 focus-visible:ring-teal-600/30"
          disabled={action.busy}
        >
          {action.busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {action.busy ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <div className="border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        New patient?{" "}
        <Link
          href="/register"
          className="font-medium text-teal-700 underline-offset-4 transition-colors hover:text-teal-800 hover:underline"
        >
          Create an account
        </Link>
      </div>
    </AuthCard>
  );
}
