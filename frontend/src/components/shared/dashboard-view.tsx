"use client";

import { useUser } from "@/components/layout/app-shell";
import { AppointmentTable } from "@/components/shared/appointment-table";
import { Messages, PageHeader, Panel } from "@/components/shared/page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/lib/hooks";
import type { Appointment } from "@/lib/types";

interface Summary {
  stats: { label: string; value: number }[];
  listTitle: string;
  appointments: Appointment[];
}

export function DashboardView() {
  const user = useUser();
  const { data, error, reload } = useApi<Summary>("/dashboard");
  return (
    <>
      <PageHeader title={`Welcome, ${user.fullName}`} description="Here is what is happening today." />
      <Messages error={error} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data?.stats.map((s) => (
          <Card key={s.label}>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Panel title={data?.listTitle ?? "Appointments"}>
        <AppointmentTable rows={data?.appointments} onChange={reload} />
      </Panel>
    </>
  );
}
