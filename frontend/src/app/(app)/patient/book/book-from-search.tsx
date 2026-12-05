"use client";

import { useSearchParams } from "next/navigation";
import { Booking } from "@/components/shared/booking";

export function BookFromSearch() {
  const params = useSearchParams();
  return (
    <Booking
      key={params.toString()}
      doctorId={params.get("doctorId") ?? undefined}
      serviceId={params.get("serviceId") ?? undefined}
    />
  );
}
