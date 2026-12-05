"use client";

import { useState } from "react";
import { TextAreaField } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formValues, post } from "@/lib/api";
import { label } from "@/lib/format";
import { useAction, useApi } from "@/lib/hooks";
import type { Ticket } from "@/lib/types";

export default function TicketsPage() {
  const tickets = useApi<Ticket[]>("/tickets");
  const [open, setOpen] = useState<Ticket | null>(null);
  const action = useAction();

  async function resolve(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = formValues(e.currentTarget);
    if (await action.run(() => post(`/tickets/${open!.id}/resolve`, body), "Ticket resolved and the patient notified.")) {
      setOpen(null);
      tickets.reload();
    }
  }

  async function take(ticket: Ticket) {
    if (await action.run(() => post(`/tickets/${ticket.id}/take`), "Ticket assigned to you.")) tickets.reload();
  }

  return (
    <>
      <PageHeader title="Support tickets" />
      <Messages error={tickets.error ?? action.error} notice={action.notice} />
      {open && (
        <Panel title={open.subject}>
          <p className="text-sm text-muted-foreground">From {open.patient.fullName}</p>
          <p className="whitespace-pre-wrap text-sm">{open.description}</p>
          <form key={open.id} onSubmit={resolve} className="space-y-3">
            <TextAreaField label="Reply" name="resolution" maxLength={4000} required />
            <div className="flex gap-2">
              <Button type="submit" disabled={action.busy}>Resolve</Button>
              <Button type="button" variant="ghost" onClick={() => setOpen(null)}>Close</Button>
            </div>
          </form>
        </Panel>
      )}
      <Panel>
        <DataTable
          rows={tickets.data}
          empty="No tickets."
          columns={[
            ["Submitted", (t) => new Date(t.submittedDate).toLocaleDateString()],
            ["Patient", (t) => t.patient.fullName],
            ["Subject", (t) => t.subject],
            ["Type", (t) => label(t.type)],
            ["Status", (t) => <Badge variant="secondary">{label(t.status)}</Badge>],
            ["Handled by", (t) => t.handledBy ?? "—"],
            ["Actions", (t) =>
              t.status === "RESOLVED" ? (
                <span className="text-xs text-muted-foreground">{t.resolution}</span>
              ) : (
                <div className="flex gap-2">
                  {t.status === "OPEN" && <Button size="sm" variant="outline" onClick={() => take(t)}>Take</Button>}
                  <Button size="sm" onClick={() => setOpen(t)}>Resolve</Button>
                </div>
              ),
            ],
          ]}
        />
      </Panel>
    </>
  );
}
