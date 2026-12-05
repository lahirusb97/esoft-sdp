"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckList, checked, Field } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { patch } from "@/lib/api";
import { useAction, useApi } from "@/lib/hooks";
import type { Clinic, Doctor, Service } from "@/lib/types";

export default function DoctorsPage() {
  const doctors = useApi<Doctor[]>("/doctors");
  const clinics = useApi<Clinic[]>("/clinics");
  const services = useApi<Service[]>("/services");
  const [editing, setEditing] = useState<Doctor | null>(null);
  const action = useAction();

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const body = {
      specialisation: data.get("specialisation"),
      licenseNumber: data.get("licenseNumber"),
      clinicIds: checked(form, "clinicIds"),
      serviceIds: checked(form, "serviceIds"),
    };
    if (await action.run(() => patch(`/doctors/${editing!.id}`, body), "Doctor saved.")) {
      setEditing(null);
      doctors.reload();
    }
  }

  return (
    <>
      <PageHeader title="Doctors" />
      <p className="text-sm text-muted-foreground">
        Add new doctors on the <Link href="/admin/users" className="text-primary hover:underline">Users page</Link>.
      </p>
      <Messages error={doctors.error ?? action.error} notice={action.notice} />
      {editing && (
        <Panel title={`Edit ${editing.fullName}`}>
          <form key={editing.id} onSubmit={save} className="space-y-4">
            <div className="grid max-w-xl gap-3 sm:grid-cols-2">
              <Field label="Specialisation" name="specialisation" defaultValue={editing.specialisation} required />
              <Field label="License number" name="licenseNumber" defaultValue={editing.licenseNumber} required />
            </div>
            <CheckList legend="Works at" name="clinicIds" options={(clinics.data ?? []).map((c) => [c.id, c.name])} selected={editing.clinics.map((c) => c.id)} />
            <CheckList legend="Provides" name="serviceIds" options={(services.data ?? []).map((s) => [s.id, s.serviceName])} selected={editing.services.map((s) => s.id)} />
            <div className="flex gap-2">
              <Button type="submit" disabled={action.busy || !clinics.data || !services.data}>Save</Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        </Panel>
      )}
      <Panel>
        <DataTable
          rows={doctors.data}
          columns={[
            ["Name", (d) => d.fullName],
            ["Specialisation", (d) => d.specialisation],
            ["License", (d) => d.licenseNumber],
            ["Clinics", (d) => d.clinics.map((c) => c.name).join(", ") || "—"],
            ["Services", (d) => d.services.map((s) => s.serviceName).join(", ") || "—"],
            ["", (d) => <Button size="sm" variant="outline" onClick={() => setEditing(d)}>Edit</Button>],
          ]}
        />
      </Panel>
    </>
  );
}
