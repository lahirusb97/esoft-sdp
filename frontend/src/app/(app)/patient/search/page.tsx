"use client";

import { useState } from "react";
import Link from "next/link";
import { Field } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { buttonVariants } from "@/components/ui/button";
import { query } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Doctor, Service } from "@/lib/types";

export default function SearchPage() {
  const [search, setSearch] = useState("");
  const doctors = useApi<Doctor[]>(`/doctors${query({ search })}`);
  const services = useApi<Service[]>(`/services${query({ search })}`);
  const book = (params: Record<string, string>) => (
    <Link className={buttonVariants({ size: "sm" })} href={{ pathname: "/patient/book", query: params }}>
      See times
    </Link>
  );

  return (
    <>
      <PageHeader title="Find care" description="Search by doctor, specialisation or service." />
      <div className="max-w-sm">
        <Field label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <Messages error={doctors.error ?? services.error} />
      <Panel title="Doctors">
        <DataTable
          rows={doctors.data}
          empty="No doctors match."
          columns={[
            ["Doctor", (d) => d.fullName],
            ["Specialisation", (d) => d.specialisation],
            ["Clinics", (d) => d.clinics.map((c) => c.name).join(", ")],
            ["", (d) => book({ doctorId: d.id })],
          ]}
        />
      </Panel>
      <Panel title="Services">
        <DataTable
          rows={services.data}
          empty="No services match."
          columns={[
            ["Service", (s) => s.serviceName],
            ["Description", (s) => s.description ?? "—"],
            ["", (s) => book({ serviceId: s.id })],
          ]}
        />
      </Panel>
    </>
  );
}
