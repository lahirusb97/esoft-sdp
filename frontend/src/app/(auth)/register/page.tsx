"use client";

import Link from "next/link";
import { AuthCard } from "@/components/forms/auth-card";
import { Field } from "@/components/forms/fields";
import { Messages } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { formValues, post } from "@/lib/api";
import { useAction } from "@/lib/hooks";

export default function RegisterPage() {
  const action = useAction();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = formValues(e.currentTarget);
    action.run(async () => {
      await post("/auth/register", body);
      // Full page load on purpose: it drops anything held for the old session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/patient/dashboard");
    });
  }

  return (
    <AuthCard title="Create your account" description="Register as a patient to book appointments.">
      <form onSubmit={submit} className="space-y-4">
        <Messages error={action.error} />
        <Field label="Full name" name="fullName" autoComplete="name" required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Phone number" name="phoneNumber" type="tel" autoComplete="tel" />
        <Field label="Password (at least 8 characters)" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <Button type="submit" className="w-full" disabled={action.busy}>
          Register
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
