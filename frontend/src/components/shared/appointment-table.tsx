"use client";

import { useState } from "react";
import { useUser } from "@/components/layout/app-shell";
import { DataTable, Messages } from "@/components/shared/page";
import { SlotPicker } from "@/components/shared/slot-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { post } from "@/lib/api";
import { label, slotLabel } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { Appointment } from "@/lib/types";

type Pending = { kind: "cancel" | "reschedule"; appointment: Appointment };

export function AppointmentTable({
  rows,
  onChange,
  empty = "No appointments.",
}: {
  rows: Appointment[] | undefined;
  onChange: () => void;
  empty?: string;
}) {
  const { role } = useUser();
  const [pending, setPending] = useState<Pending | null>(null);
  const [reason, setReason] = useState("");
  const action = useAction();
  const canChange = role === "PATIENT" || role === "RECEPTIONIST";
  const canClose = role === "DOCTOR" || role === "RECEPTIONIST";

  async function send(id: string, path: string, body: object, success: string) {
    if (await action.run(() => post(`/appointments/${id}/${path}`, body), success)) {
      setPending(null);
      setReason("");
      onChange();
    }
  }

  function open(kind: Pending["kind"], appointment: Appointment) {
    setReason("");
    setPending({ kind, appointment });
  }

  const columns: [string, (a: Appointment) => React.ReactNode][] = [
    ["When", (a) => slotLabel(a.schedule)],
    ...(role === "PATIENT" ? [] : [["Patient", (a: Appointment) => a.patient.fullName] as [string, (a: Appointment) => React.ReactNode]]),
    ["Doctor", (a) => a.doctor.fullName],
    ["Clinic", (a) => a.clinic.name],
    ["Service", (a) => a.service?.serviceName ?? "—"],
    [
      "Status",
      (a) => (
        <div className="space-y-1">
          <Badge variant={a.status === "BOOKED" ? "default" : "secondary"}>{label(a.status)}</Badge>
          {a.cancelReason && <p className="text-xs text-muted-foreground">{a.cancelReason}</p>}
        </div>
      ),
    ],
  ];
  if (canChange || canClose) {
    columns.push([
      "Actions",
      (a) =>
        a.status === "BOOKED" && (
          <div className="flex flex-wrap gap-2">
            {canChange && (
              <>
                <Button size="sm" variant="outline" onClick={() => open("reschedule", a)}>
                  Reschedule
                </Button>
                <Button size="sm" variant="destructive" onClick={() => open("cancel", a)}>
                  Cancel
                </Button>
              </>
            )}
            {canClose && (
              <>
                <Button size="sm" variant="outline" disabled={action.busy} onClick={() => send(a.id, "outcome", { status: "COMPLETED" }, "Marked as completed.")}>
                  Completed
                </Button>
                <Button size="sm" variant="ghost" disabled={action.busy} onClick={() => send(a.id, "outcome", { status: "NO_SHOW" }, "Marked as no-show.")}>
                  No-show
                </Button>
              </>
            )}
          </div>
        ),
    ]);
  }

  return (
    <div className="space-y-4">
      <Messages error={action.error} notice={action.notice} />
      <DataTable rows={rows} columns={columns} empty={empty} />
      {pending && (
        <div className="space-y-3 rounded-xl border border-teal-200/80 bg-teal-50/40 p-4">
          <p className="font-medium">
            {pending.kind === "cancel" ? "Cancel" : "Reschedule"} the appointment on{" "}
            {slotLabel(pending.appointment.schedule)}
          </p>
          {pending.kind === "cancel" ? (
            <div className="flex flex-wrap gap-2">
              <Input className="max-w-sm" placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
              <Button variant="destructive" disabled={action.busy} onClick={() => send(pending.appointment.id, "cancel", { reason: reason || undefined }, "Appointment cancelled.")}>
                Confirm cancellation
              </Button>
            </div>
          ) : (
            <SlotPicker
              serviceId={pending.appointment.service?.id}
              clinicId={role === "RECEPTIONIST" ? pending.appointment.clinic.id : undefined}
              actionLabel="Move here"
              onSelect={(slot) => send(pending.appointment.id, "reschedule", { scheduleId: slot.id }, "Appointment rescheduled.")}
            />
          )}
          <Button variant="ghost" onClick={() => setPending(null)}>
            Close
          </Button>
        </div>
      )}
    </div>
  );
}
