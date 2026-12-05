"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { api, formValues, patch, post } from "@/lib/api";
import { label, slotLabel, time, todayIso } from "@/lib/format";
import { useAction, useApi } from "@/lib/hooks";
import type { MySlot, Profile } from "@/lib/types";

type DoctorProfile = Profile & { doctor: { clinics: { id: string; name: string }[] } };

export default function SchedulePage() {
  const slots = useApi<MySlot[]>("/schedules/mine");
  const profile = useApi<DoctorProfile>("/profile");
  const [editing, setEditing] = useState<MySlot | null>(null);
  const [removing, setRemoving] = useState<MySlot | null>(null);
  const action = useAction();
  const clinics = profile.data?.doctor.clinics ?? [];

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = formValues(form);
    const ok = await action.run(
      () => (editing ? patch(`/schedules/${editing.id}`, body) : post("/schedules", body)),
      editing ? "Slot updated. Any booked patient has been notified." : "Slot added.",
    );
    if (ok) {
      if (!editing) form.reset();
      setEditing(null);
      slots.reload();
    }
  }

  async function remove(slot: MySlot) {
    if (await action.run(() => api(`/schedules/${slot.id}`, { method: "DELETE" }), "Slot deleted.")) {
      setRemoving(null);
      slots.reload();
    }
  }

  return (
    <>
      <PageHeader title="Your schedule" description="Create, edit and delete time slots. Each slot takes one patient." />
      <Messages error={slots.error ?? action.error} notice={action.notice} />
      <Panel title={editing ? `Edit slot: ${slotLabel(editing)}` : "Add a slot"}>
        <form key={editing?.id ?? "new"} onSubmit={save} className="grid items-end gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <SelectField key={clinics.length} label="Clinic" name="clinicId" required defaultValue={editing?.clinic.id} options={clinics.map((c) => [c.id, c.name])} />
          <Field label="Date" name="date" type="date" min={todayIso()} defaultValue={editing?.date} required />
          <Field label="Start" name="startTime" type="time" defaultValue={editing && time(editing.startTime) || ""} required />
          <Field label="End" name="endTime" type="time" defaultValue={editing && time(editing.endTime) || ""} required />
          <SelectField label="Type" name="consultationType" defaultValue={editing?.consultationType} options={[["IN_PERSON", "In person"], ["ONLINE", "Online"]]} />
          <div className="flex gap-2">
            <Button type="submit" disabled={action.busy || !clinics.length}>{editing ? "Save" : "Add"}</Button>
            {editing && <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>}
          </div>
        </form>
        {profile.data && !clinics.length && (
          <p className="text-sm text-muted-foreground">Ask an administrator to assign you to a clinic.</p>
        )}
      </Panel>
      {removing && (
        <Panel title="Delete slot?">
          <p className="text-sm">
            {slotLabel(removing)}
            {removing.appointment && `. ${removing.appointment.patient.fullName} is booked and will be notified of the cancellation.`}
          </p>
          <div className="flex gap-2">
            <Button variant="destructive" disabled={action.busy} onClick={() => remove(removing)}>Delete</Button>
            <Button variant="ghost" onClick={() => setRemoving(null)}>Keep</Button>
          </div>
        </Panel>
      )}
      <Panel title="Upcoming slots">
        <DataTable
          rows={slots.data}
          empty="No slots yet."
          columns={[
            ["When", (s) => slotLabel(s)],
            ["Clinic", (s) => s.clinic.name],
            ["Type", (s) => label(s.consultationType)],
            ["Patient", (s) => s.appointment?.patient.fullName ?? (s.status === "BLOCKED" ? "Blocked" : "Free")],
            ["Actions", (s) => (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing(s)}>Edit</Button>
                <Button size="sm" variant="destructive" onClick={() => setRemoving(s)}>Delete</Button>
              </div>
            )],
          ]}
        />
      </Panel>
    </>
  );
}
