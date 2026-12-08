"use client";

import { useSearchParams } from "next/navigation";
import { Booking } from "@/components/shared/booking";
import { useApi } from "@/lib/hooks";
import type { Profile } from "@/lib/types";

export function BookFromSearch() {
  const params = useSearchParams();
  // The search starts from the patient's saved preferences; they can change it.
  const profile = useApi<Profile>("/profile");
  if (!profile.data && !profile.error) return <p className="text-sm text-muted-foreground">Loading...</p>;
  const prefs = profile.data?.patient;
  return (
    <Booking
      key={params.toString()}
      doctorId={params.get("doctorId") ?? undefined}
      serviceId={params.get("serviceId") ?? undefined}
      preferredClinicId={prefs?.preferredClinicId ?? undefined}
      consultationType={prefs?.preferredConsultationType ?? undefined}
    />
  );
}
