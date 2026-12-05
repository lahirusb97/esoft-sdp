"use client";

import { useState } from "react";
import Link from "next/link";
import { Field } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { formValues, post, query } from "@/lib/api";
import { useAction, useApi } from "@/lib/hooks";
import type { Patient } from "@/lib/types";

export default function PatientsPage() {
  const [search, setSearch] = useState("");
  const patients = useApi<Patient[]>(`/patients${query({ search })}`);
  const action = useAction();

  async function register(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await action.run(() => post("/patients", formValues(form)), "Patient registered. They have been emailed a link to set a password.")) {
      form.reset();
      patients.reload();
    }
  }

  return (
    <>
      <PageHeader title="Patients" />
      <Messages error={patients.error ?? action.error} notice={action.notice} />
      <Panel title="Register a walk-in patient">
        <form onSubmit={register} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Full name" name="fullName" required />
          <Field label="Email" name="email" type="email" required />
          <Field label="Phone number" name="phoneNumber" />
          <Button type="submit" className="justify-self-start" disabled={action.busy}>Register</Button>
        </form>
      </Panel>
      <Panel title="Find a patient">
        <div className="max-w-sm">
          <Field label="Name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <DataTable
          rows={patients.data}
          empty="No patients match."
          columns={[
            ["Name", (p) => p.fullName],
            ["Email", (p) => p.email],
            ["Phone", (p) => p.phoneNumber ?? "—"],
            ["", (p) => (
              <Link className={buttonVariants({ size: "sm" })} href={{ pathname: "/reception/book", query: { patientId: p.id } }}>
                Book
              </Link>
            )],
          ]}
        />
      </Panel>
    </>
  );
}
