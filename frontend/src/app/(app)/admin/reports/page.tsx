"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { buttonVariants } from "@/components/ui/button";
import { API_URL, query } from "@/lib/api";
import { todayIso } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Clinic } from "@/lib/types";

interface Row {
  name: string;
  total: number;
  completed: number;
  cancelled: number;
  noShow: number;
}

interface Report {
  totals: Row;
  byClinic: Row[];
  byDoctor: Row[];
  byService: Row[];
  openTickets: number;
}

export default function ReportsPage() {
  const [from, setFrom] = useState(() => todayIso(-30));
  const [to, setTo] = useState(() => todayIso(30));
  const [clinicId, setClinic] = useState("");
  const params = query({ from, to, clinicId });
  const report = useApi<Report>(`/reports/summary${params}`);
  const clinics = useApi<Clinic[]>("/clinics");

  const table = (title: string, rows: Row[] | undefined) => (
    <Panel title={title}>
      <DataTable
        rows={rows?.map((r) => ({ ...r, id: r.name }))}
        empty="No appointments in this period."
        columns={[
          ["Name", (r) => r.name],
          ["Total", (r) => r.total],
          ["Completed", (r) => r.completed],
          ["Cancelled", (r) => r.cancelled],
          ["No-show", (r) => r.noShow],
        ]}
      />
    </Panel>
  );

  return (
    <>
      <PageHeader title="Reports" description="Appointments by slot date." />
      <div className="grid max-w-3xl items-end gap-3 sm:grid-cols-4">
        <Field label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <SelectField label="Clinic" placeholder="All clinics" value={clinicId} onChange={(e) => setClinic(e.target.value)} options={(clinics.data ?? []).map((c) => [c.id, c.name])} />
        <a className={buttonVariants()} href={`${API_URL}/reports/summary.pdf${params}`}>Export PDF</a>
      </div>
      <Messages error={report.error} />
      {report.data && <p className="text-sm">Open support tickets: {report.data.openTickets}</p>}
      {table("Summary", report.data && [report.data.totals])}
      {table("By clinic", report.data?.byClinic)}
      {table("By doctor", report.data?.byDoctor)}
      {table("By service", report.data?.byService)}
    </>
  );
}
