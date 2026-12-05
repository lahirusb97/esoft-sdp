"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SelectField } from "@/components/forms/fields";
import { Booking } from "@/components/shared/booking";
import { Messages, Panel } from "@/components/shared/page";
import { useApi } from "@/lib/hooks";
import type { Patient, Profile } from "@/lib/types";

type DeskProfile = Profile & { receptionist: { clinic: { id: string; name: string } } };

export function DeskBooking() {
  const preset = useSearchParams().get("patientId") ?? "";
  const [picked, setPicked] = useState<string | null>(null);
  const patientId = picked ?? preset;
  const patients = useApi<Patient[]>("/patients");
  const profile = useApi<DeskProfile>("/profile");
  const clinic = profile.data?.receptionist.clinic;

  return (
    <>
      <Messages error={patients.error ?? profile.error} />
      <Panel title="Patient">
        <div className="max-w-md">
          <SelectField label="Choose a patient" placeholder="Select..." value={patientId} onChange={(e) => setPicked(e.target.value)} options={(patients.data ?? []).map((p) => [p.id, `${p.fullName} (${p.email})`])} />
        </div>
        <p className="text-sm text-muted-foreground">
          Not listed? Search or register them on the{" "}
          <Link href="/reception/patients" className="text-primary hover:underline">Patients page</Link>.
        </p>
      </Panel>
      {patientId && clinic && <Booking key={patientId} patientId={patientId} clinicId={clinic.id} />}
    </>
  );
}
