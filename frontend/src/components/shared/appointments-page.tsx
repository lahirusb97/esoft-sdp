"use client";

import { AppointmentTable } from "@/components/shared/appointment-table";
import { Messages, PageHeader, Panel } from "@/components/shared/page";
import { useApi } from "@/lib/hooks";
import type { Appointment } from "@/lib/types";

export function AppointmentsPage({ title, views }: { title: string; views: ("upcoming" | "history")[] }) {
  return (
    <>
      <PageHeader title={title} />
      {views.map((view) => (
        <Section key={view} view={view} />
      ))}
    </>
  );
}

function Section({ view }: { view: "upcoming" | "history" }) {
  const { data, error, reload } = useApi<Appointment[]>(`/appointments?view=${view}`);
  return (
    <Panel title={view === "upcoming" ? "Upcoming" : "Past and cancelled"}>
      <Messages error={error} />
      <AppointmentTable rows={data} onChange={reload} />
    </Panel>
  );
}
