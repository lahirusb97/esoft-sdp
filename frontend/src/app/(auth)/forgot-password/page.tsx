"use client";

import Link from "next/link";
import { AuthCard } from "@/components/forms/auth-card";
import { Field } from "@/components/forms/fields";
import { Messages } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { formValues, post } from "@/lib/api";
import { useAction } from "@/lib/hooks";

export default function ForgotPasswordPage() {
  const action = useAction();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = formValues(e.currentTarget);
    action.run(() => post("/auth/forgot-password", body), "If that email is registered, a reset link is on its way.");
  }

  return (
    <AuthCard title="Reset your password" description="We will email you a link.">
      <form onSubmit={submit} className="space-y-4">
        <Messages error={action.error} notice={action.notice} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Button type="submit" className="w-full" disabled={action.busy}>
          Send link
        </Button>
      </form>
      <Link href="/login" className="block text-center text-sm text-primary hover:underline">
        Back to sign in
      </Link>
    </AuthCard>
  );
}
