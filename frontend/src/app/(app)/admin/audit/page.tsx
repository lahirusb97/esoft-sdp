"use client";

import { useState } from "react";
import { Field } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formValues, query } from "@/lib/api";
import { label } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { AuditPage } from "@/lib/types";

const PAGE_SIZE = 25;

export default function AuditLogPage() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const logs = useApi<AuditPage>(`/audit-logs${query({ ...filters, page: String(page), pageSize: String(PAGE_SIZE) })}`);
  const pages = logs.data ? Math.max(1, Math.ceil(logs.data.total / PAGE_SIZE)) : 1;

  function search(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFilters(formValues(e.currentTarget));
    setPage(1);
  }

  return (
    <>
      <PageHeader title="Audit log" description="Sign-ins, failed logins, lockouts and administrative changes, newest first." />
      <Panel>
        <form onSubmit={search} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Field label="Action contains" name="action" placeholder="e.g. login" maxLength={60} />
          <Field label="User name or email" name="user" maxLength={120} />
          <Field label="From" name="from" type="date" />
          <Field label="To" name="to" type="date" />
          <div className="flex gap-2">
            <Button type="submit">Search</Button>
            <Button type="reset" variant="ghost" onClick={() => { setFilters({}); setPage(1); }}>Clear</Button>
          </div>
        </form>
      </Panel>
      <Messages error={logs.error} />
      <Panel>
        <DataTable
          rows={logs.data?.items}
          empty="No audit entries match your search."
          columns={[
            ["Time", (l) => new Date(l.timestamp).toLocaleString()],
            ["User", (l) => (l.user ? <span>{l.user.fullName}<br /><span className="text-xs text-muted-foreground">{l.user.email} · {label(l.user.role)}</span></span> : "—")],
            ["Action", (l) => <Badge variant="secondary">{l.action}</Badge>],
            ["Target", (l) => (l.entityType ? `${l.entityType}${l.entityId ? ` ${l.entityId.slice(0, 8)}` : ""}` : "—")],
            ["IP address", (l) => l.ipAddress ?? "—"],
          ]}
        />
        {logs.data && (
          <div className="flex items-center gap-3 text-sm">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span>Page {page} of {pages} ({logs.data.total} entries)</span>
            <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        )}
      </Panel>
    </>
  );
}
