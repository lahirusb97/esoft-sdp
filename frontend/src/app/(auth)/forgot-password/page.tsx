"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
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
      <form method="post" onSubmit={submit} className="space-y-5">
        <Messages error={action.error} notice={action.notice} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Button
          type="submit"
          className="h-11 w-full cursor-pointer rounded-xl bg-[#0D5C5E] text-sm font-medium text-white shadow-sm shadow-teal-950/15 transition-all hover:bg-[#0A484A] focus-visible:border-teal-700 focus-visible:ring-teal-600/30"
          disabled={action.busy}
        >
          {action.busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Send link
        </Button>
      </form>
      <div className="border-t border-slate-100 pt-5 text-center">
        <Link
          href="/login"
          className="text-sm font-medium text-teal-700 underline-offset-4 transition-colors hover:text-teal-800 hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    </AuthCard>
  );
}
