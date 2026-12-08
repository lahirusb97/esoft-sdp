"use client";

import { Field, SelectField, TextAreaField } from "@/components/forms/fields";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formValues, post } from "@/lib/api";
import { label } from "@/lib/format";
import { useAction, useApi } from "@/lib/hooks";
import type { Ticket } from "@/lib/types";

export default function SupportPage() {
  const { data, error, reload } = useApi<Ticket[]>("/tickets");
  const action = useAction();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await action.run(() => post("/tickets", formValues(form)), "Sent. We will reply here and by email.")) {
      form.reset();
      reload();
    }
  }

  return (
    <>
      <PageHeader title="Support" description="Send an inquiry, a complaint or feedback about your care." />
      <Messages error={error ?? action.error} notice={action.notice} />
      <Panel title="New request">
        <form onSubmit={submit} className="grid max-w-xl gap-4">
          <SelectField label="Type" name="type" options={[["INQUIRY", "Inquiry"], ["COMPLAINT", "Complaint"], ["FEEDBACK", "Feedback"]]} />
          <Field label="Subject" name="subject" maxLength={150} required />
          <TextAreaField label="Details" name="description" maxLength={4000} required />
          <Button type="submit" className="justify-self-start" disabled={action.busy}>Send</Button>
        </form>
      </Panel>
      <Panel title="Your requests">
        <DataTable
          rows={data}
          empty="You have not sent any requests."
          columns={[
            ["Subject", (t) => t.subject],
            ["Type", (t) => label(t.type)],
            ["Status", (t) => <Badge variant="secondary">{label(t.status)}</Badge>],
            ["Reply", (t) => t.resolution ?? "—"],
          ]}
        />
      </Panel>
    </>
  );
}
