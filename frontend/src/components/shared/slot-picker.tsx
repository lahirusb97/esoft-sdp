"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/forms/fields";
import { DataTable, Messages } from "@/components/shared/page";
import { Button } from "@/components/ui/button";
import { query } from "@/lib/api";
import { consultationTypes, label, slotLabel, todayIso } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { AvailableSlot, Clinic, Doctor, Service } from "@/lib/types";

/** Search for open slots, starting from either a doctor or a service. */
export function SlotPicker({
  doctorId: initialDoctor = "",
  serviceId: initialService = "",
  clinicId: fixedClinic,
  preferredClinicId: initialClinic = "",
  consultationType: initialType = "",
  actionLabel = "Select",
  onSelect,
}: {
  doctorId?: string;
  serviceId?: string;
  clinicId?: string;
  /** Starting value of the clinic filter when the clinic is not fixed. */
  preferredClinicId?: string;
  /** Starting value of the consultation type filter, such as the patient's preference. */
  consultationType?: string;
  actionLabel?: string;
  onSelect: (slot: AvailableSlot, serviceId: string) => void;
}) {
  const [doctorId, setDoctor] = useState(initialDoctor);
  const [serviceId, setService] = useState(initialService);
  const [clinic, setClinic] = useState(initialClinic);
  const [date, setDate] = useState("");
  const [consultationType, setType] = useState(initialType);
  const clinicId = fixedClinic ?? clinic;
  const doctors = useApi<Doctor[]>("/doctors");
  const services = useApi<Service[]>("/services");
  const clinics = useApi<Clinic[]>("/clinics");
  const slots = useApi<AvailableSlot[]>(`/schedules/available${query({ doctorId, serviceId, clinicId, date, consultationType })}`);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SelectField label="Service" placeholder="Any service" value={serviceId} onChange={(e) => setService(e.target.value)} options={(services.data ?? []).map((s) => [s.id, s.serviceName])} />
        <SelectField label="Doctor" placeholder="Any doctor" value={doctorId} onChange={(e) => setDoctor(e.target.value)} options={(doctors.data ?? []).map((d) => [d.id, `${d.fullName} (${d.specialisation})`])} />
        {!fixedClinic && (
          <SelectField label="Clinic" placeholder="Any clinic" value={clinic} onChange={(e) => setClinic(e.target.value)} options={(clinics.data ?? []).map((c) => [c.id, c.name])} />
        )}
        <SelectField label="Consultation type" placeholder="Any type" value={consultationType} onChange={(e) => setType(e.target.value)} options={consultationTypes} />
        <Field label="Date" type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <Messages error={slots.error} />
      <div className="max-h-96 overflow-auto">
        <DataTable
          rows={slots.data}
          empty="No open slots match your search."
          columns={[
            ["When", (s) => slotLabel(s)],
            ["Doctor", (s) => s.doctor.fullName],
            ["Clinic", (s) => s.clinic.name],
            ["Type", (s) => label(s.consultationType)],
            ["", (s) => <Button size="sm" onClick={() => onSelect(s, serviceId)}>{actionLabel}</Button>],
          ]}
        />
      </div>
    </div>
  );
}
