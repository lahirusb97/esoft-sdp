import { AppointmentsPage } from "@/components/shared/appointments-page";

export default function Page() {
  return <AppointmentsPage title="Appointments" views={["upcoming", "history"]} />;
}
