import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page";
import { DeskBooking } from "./desk-booking";

export default function Page() {
  return (
    <>
      <PageHeader title="Book for a patient" description="Slots at your clinic." />
      <Suspense>
        <DeskBooking />
      </Suspense>
    </>
  );
}
