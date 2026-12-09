"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AuthCard } from "@/components/forms/auth-card";
import { Field } from "@/components/forms/fields";
import { Messages } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { formValues, post } from "@/lib/api";
import { useAction } from "@/lib/hooks";

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const action = useAction();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { password } = formValues(e.currentTarget);
    action.run(() => post("/auth/reset-password", { token, password }), "Password saved. You can sign in now.");
  }

  return (
    <AuthCard title="Set your password" description="Choose a password of at least 8 characters.">
      <form method="post" onSubmit={submit} className="space-y-5">
        <Messages error={token ? action.error : "This page needs the link from your email."} notice={action.notice} />
        <Field label="New password" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <Button
          type="submit"
          className="h-11 w-full cursor-pointer rounded-xl bg-[#0D5C5E] text-sm font-medium text-white shadow-sm shadow-teal-950/15 transition-all hover:bg-[#0A484A] focus-visible:border-teal-700 focus-visible:ring-teal-600/30"
          disabled={action.busy || !token}
        >
          {action.busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Save password
        </Button>
      </form>
      <div className="border-t border-slate-100 pt-5 text-center">
        <Link
          href="/login"
          className="text-sm font-medium text-teal-700 underline-offset-4 transition-colors hover:text-teal-800 hover:underline"
        >
          Go to sign in
        </Link>
      </div>
    </AuthCard>
  );
}
