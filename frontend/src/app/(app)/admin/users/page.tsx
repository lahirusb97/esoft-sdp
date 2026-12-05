"use client";

import { useState } from "react";
import { CheckList, checked, Field, SelectField } from "@/components/forms/fields";
import { useUser } from "@/components/layout/app-shell";
import { roleNames } from "@/components/layout/nav";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formValues, patch, post, query } from "@/lib/api";
import { label } from "@/lib/format";
import { useAction, useApi } from "@/lib/hooks";
import type { Clinic, Role, Service, User } from "@/lib/types";

const roles = Object.entries(roleNames) as [Role, string][];

export default function UsersPage() {
  const me = useUser();
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role>("DOCTOR");
  const users = useApi<User[]>(`/users${query({ role: filter, search })}`);
  const clinics = useApi<Clinic[]>("/clinics");
  const services = useApi<Service[]>("/services");
  const action = useAction();

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = formValues(form);
    delete values.clinicIds;
    delete values.serviceIds;
    const body = {
      ...values,
      ...(role === "DOCTOR" && { clinicIds: checked(form, "clinicIds"), serviceIds: checked(form, "serviceIds") }),
    };
    if (await action.run(() => post("/users", body), "User created and emailed a link to set a password.")) {
      form.reset();
      users.reload();
    }
  }

  async function change(work: () => Promise<unknown>, message: string) {
    if (await action.run(work, message)) users.reload();
  }

  const isLocked = (u: User) => !!u.lockedUntil && new Date(u.lockedUntil) > new Date();
  const clinicOptions = (clinics.data ?? []).map((c): [string, string] => [c.id, c.name]);

  return (
    <>
      <PageHeader title="Users" description="Create staff and patient accounts, disable or unlock them." />
      <Messages error={users.error ?? action.error} notice={action.notice} />
      <Panel title="New user">
        <form onSubmit={create} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SelectField label="Role" name="role" value={role} onChange={(e) => setRole(e.target.value as Role)} options={roles} />
            <Field label="Full name" name="fullName" required />
            <Field label="Email" name="email" type="email" required />
            <Field label="Phone number" name="phoneNumber" />
            {role === "DOCTOR" && (
              <>
                <Field label="Specialisation" name="specialisation" required />
                <Field label="License number" name="licenseNumber" required />
              </>
            )}
            {role === "RECEPTIONIST" && (
              <>
                <SelectField label="Clinic" name="clinicId" placeholder="Select..." required options={clinicOptions} />
                <Field label="Desk extension" name="deskExtension" />
              </>
            )}
          </div>
          {role === "DOCTOR" && (
            <>
              <CheckList legend="Works at" name="clinicIds" options={clinicOptions} />
              <CheckList legend="Provides" name="serviceIds" options={(services.data ?? []).map((s) => [s.id, s.serviceName])} />
            </>
          )}
          <Button type="submit" disabled={action.busy}>Create user</Button>
        </form>
      </Panel>
      <Panel title="All users">
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <SelectField label="Role" placeholder="All roles" value={filter} onChange={(e) => setFilter(e.target.value)} options={roles} />
          <Field label="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <DataTable
          rows={users.data}
          columns={[
            ["Name", (u) => u.fullName],
            ["Email", (u) => u.email],
            ["Role", (u) => roleNames[u.role]],
            ["Status", (u) => <Badge variant="secondary">{isLocked(u) ? "Locked" : label(u.accountStatus)}</Badge>],
            ["Actions", (u) => (
              <div className="flex gap-2">
                {isLocked(u) && (
                  <Button size="sm" variant="outline" onClick={() => change(() => post(`/users/${u.id}/unlock`), "Account unlocked.")}>Unlock</Button>
                )}
                {u.id !== me.id && (
                  <Button
                    size="sm"
                    variant={u.accountStatus === "ACTIVE" ? "destructive" : "outline"}
                    onClick={() => change(() => patch(`/users/${u.id}`, { accountStatus: u.accountStatus === "ACTIVE" ? "DISABLED" : "ACTIVE" }), "Account updated.")}
                  >
                    {u.accountStatus === "ACTIVE" ? "Disable" : "Enable"}
                  </Button>
                )}
              </div>
            )],
          ]}
        />
      </Panel>
    </>
  );
}
