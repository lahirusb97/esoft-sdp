"use client";

import { useState } from "react";
import { CheckList, checked, Field, SelectField } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formValues, patch, post } from "@/lib/api";
import { useAction, useApi } from "@/lib/hooks";
import type { Clinic, Service } from "@/lib/types";

export default function ClinicsPage() {
  const clinics = useApi<Clinic[]>("/clinics");
  const services = useApi<Service[]>("/services");
  const [editing, setEditing] = useState<Clinic | null>(null);
  const action = useAction();

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { isActive, ...values } = formValues(form);
    delete values.serviceIds;
    const body = { ...values, serviceIds: checked(form, "serviceIds"), ...(editing && { isActive: isActive === "true" }) };
    const ok = await action.run(() => (editing ? patch(`/clinics/${editing.id}`, body) : post("/clinics", body)), "Clinic saved.");
    if (ok) {
      form.reset();
      setEditing(null);
      clinics.reload();
    }
  }

  return (
    <>
      <PageHeader title="Clinics" />
      <Messages error={clinics.error ?? action.error} notice={action.notice} />
      <Panel title={editing ? `Edit ${editing.name}` : "New clinic"}>
        <form key={editing?.id ?? "new"} onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Name" name="name" defaultValue={editing?.name} required />
            <Field label="Location" name="location" defaultValue={editing?.location} required />
            <Field label="Contact email" name="contactEmail" type="email" defaultValue={editing?.contactEmail} required />
            {editing && <SelectField label="Status" name="isActive" defaultValue={String(editing.isActive)} options={[["true", "Active"], ["false", "Inactive"]]} />}
          </div>
          <CheckList key={services.data?.length ?? 0} legend="Offers" name="serviceIds" options={(services.data ?? []).map((s) => [s.id, s.serviceName])} selected={editing?.services.map((s) => s.id)} />
          <div className="flex gap-2">
            <Button type="submit" disabled={action.busy || !services.data}>Save</Button>
            {editing && <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>}
          </div>
        </form>
      </Panel>
      <Panel>
        <DataTable
          rows={clinics.data}
          columns={[
            ["Name", (c) => c.name],
            ["Location", (c) => c.location],
            ["Email", (c) => c.contactEmail],
            ["Services", (c) => c.services.map((s) => s.serviceName).join(", ") || "—"],
            ["Status", (c) => <Badge variant="secondary">{c.isActive ? "Active" : "Inactive"}</Badge>],
            ["", (c) => <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Edit</Button>],
          ]}
        />
      </Panel>
    </>
  );
}
