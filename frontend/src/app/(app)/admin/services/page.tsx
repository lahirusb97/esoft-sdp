"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formValues, patch, post } from "@/lib/api";
import { useAction, useApi } from "@/lib/hooks";
import type { Service } from "@/lib/types";

export default function ServicesPage() {
  const services = useApi<Service[]>("/services");
  const [editing, setEditing] = useState<Service | null>(null);
  const action = useAction();

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { isActive, ...values } = formValues(form);
    const body = editing ? { ...values, description: values.description ?? "", isActive: isActive === "true" } : values;
    const ok = await action.run(() => (editing ? patch(`/services/${editing.id}`, body) : post("/services", body)), "Service saved.");
    if (ok) {
      form.reset();
      setEditing(null);
      services.reload();
    }
  }

  return (
    <>
      <PageHeader title="Services" />
      <Messages error={services.error ?? action.error} notice={action.notice} />
      <Panel title={editing ? `Edit ${editing.serviceName}` : "New service"}>
        <form key={editing?.id ?? "new"} onSubmit={save} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Name" name="serviceName" defaultValue={editing?.serviceName} required />
          <Field label="Description" name="description" defaultValue={editing?.description ?? ""} />
          {editing && <SelectField label="Status" name="isActive" defaultValue={String(editing.isActive)} options={[["true", "Active"], ["false", "Inactive"]]} />}
          <div className="flex gap-2">
            <Button type="submit" disabled={action.busy}>Save</Button>
            {editing && <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>}
          </div>
        </form>
      </Panel>
      <Panel>
        <DataTable
          rows={services.data}
          columns={[
            ["Name", (s) => s.serviceName],
            ["Description", (s) => s.description || "—"],
            ["Status", (s) => <Badge variant="secondary">{s.isActive ? "Active" : "Inactive"}</Badge>],
            ["", (s) => <Button size="sm" variant="outline" onClick={() => setEditing(s)}>Edit</Button>],
          ]}
        />
      </Panel>
    </>
  );
}
