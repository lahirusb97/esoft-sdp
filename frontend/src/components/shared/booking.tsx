"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/forms/fields";
import { Messages, Panel } from "@/components/shared/page";
import { SlotPicker } from "@/components/shared/slot-picker";
import { Button } from "@/components/ui/button";
import { formValues, post } from "@/lib/api";
import { slotLabel } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { AvailableSlot } from "@/lib/types";

export function Booking({
  patientId,
  clinicId,
  doctorId,
  serviceId,
  preferredClinicId,
  consultationType,
}: {
  patientId?: string;
  clinicId?: string;
  doctorId?: string;
  serviceId?: string;
  preferredClinicId?: string;
  consultationType?: string;
}) {
  const [choice, setChoice] = useState<{ slot: AvailableSlot; serviceId: string } | null>(null);
  const [round, setRound] = useState(0);
  const action = useAction();

  async function confirm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = { ...formValues(e.currentTarget), scheduleId: choice!.slot.id, patientId };
    const ok = await action.run(() => post("/appointments", body), "Appointment booked. A confirmation has been sent.");
    if (ok) setChoice(null);
    // Reload the slot list either way, in case the slot was taken.
    setRound((r) => r + 1);
  }

  return (
    <>
      <Messages error={action.error} notice={action.notice} />
      {choice && (
        <Panel title="Confirm booking">
          <p className="text-sm">
            {slotLabel(choice.slot)} with {choice.slot.doctor.fullName} at {choice.slot.clinic.name}
          </p>
          <form key={choice.slot.id} onSubmit={confirm} className="grid items-end gap-3 sm:grid-cols-3">
            <SelectField label="Service (optional)" name="serviceId" placeholder="None" defaultValue={choice.serviceId} options={choice.slot.services.map((s) => [s.id, s.serviceName])} />
            <Field label="Reason (optional)" name="reason" maxLength={255} />
            <div className="flex gap-2">
              <Button type="submit" disabled={action.busy}>Confirm</Button>
              <Button type="button" variant="ghost" onClick={() => setChoice(null)}>Back</Button>
            </div>
          </form>
        </Panel>
      )}
      <Panel title="Open time slots">
        <SlotPicker key={round} clinicId={clinicId} doctorId={doctorId} serviceId={serviceId} preferredClinicId={preferredClinicId} consultationType={consultationType} actionLabel="Book" onSelect={(slot, service) => setChoice({ slot, serviceId: service })} />
      </Panel>
    </>
  );
}
