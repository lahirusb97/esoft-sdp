"use client";

import { Field, SelectField } from "@/components/forms/fields";
import { Messages, PageHeader, Panel } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { formValues, patch, post } from "@/lib/api";
import { useAction, useApi } from "@/lib/hooks";
import type { Profile } from "@/lib/types";

export default function ProfilePage() {
  const { data, error, reload } = useApi<Profile>("/profile");
  const action = useAction();

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = formValues(e.currentTarget);
    if (await action.run(() => patch("/profile", body), "Profile saved.")) reload();
  }

  return (
    <>
      <PageHeader title="Your profile" />
      <Messages error={error ?? action.error} notice={action.notice} />
      {data && (
        <Panel>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="fullName" defaultValue={data.fullName} required />
            <Field label="Email" value={data.email} disabled readOnly />
            <Field label="Phone number" name="phoneNumber" defaultValue={data.phoneNumber ?? ""} />
            {data.role === "PATIENT" && (
              <>
                <Field label="Date of birth" name="dateOfBirth" type="date" defaultValue={data.patient?.dateOfBirth ?? ""} />
                <SelectField label="Gender" name="gender" placeholder="Not set" defaultValue={data.patient?.gender ?? ""} options={[["MALE", "Male"], ["FEMALE", "Female"], ["OTHER", "Other"]]} />
                <Field label="Address" name="address" defaultValue={data.patient?.address ?? ""} />
                <Field label="Appointment preferences" name="apptPreferences" defaultValue={data.patient?.apptPreferences ?? ""} />
              </>
            )}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={action.busy}>Save changes</Button>
            </div>
          </form>
        </Panel>
      )}
      {data && (
        <Panel title="Password">
          <Button
            variant="outline"
            disabled={action.busy}
            onClick={() => action.run(() => post("/auth/forgot-password", { email: data.email }), "A password reset link was emailed to you.")}
          >
            Email me a password reset link
          </Button>
        </Panel>
      )}
    </>
  );
}
