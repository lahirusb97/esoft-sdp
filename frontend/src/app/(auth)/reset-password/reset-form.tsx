"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
      <form onSubmit={submit} className="space-y-4">
        <Messages error={token ? action.error : "This page needs the link from your email."} notice={action.notice} />
        <Field label="New password" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <Button type="submit" className="w-full" disabled={action.busy || !token}>
          Save password
        </Button>
      </form>
      <Link href="/login" className="block text-center text-sm text-primary hover:underline">
        Go to sign in
      </Link>
    </AuthCard>
  );
}
