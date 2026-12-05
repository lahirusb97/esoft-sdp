"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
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
      <form onSubmit={handleSubmit} className="space-y-5">
        <Messages error={action.error} />
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" placeholder="name@clinic.com" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="text-sm text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="pr-10" required />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={action.busy}>
          {action.busy ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        New patient?{" "}
        <Link href="/register" className="text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
