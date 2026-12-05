"use client";

import { useState } from "react";
import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { post } from "@/lib/api";
import { slotLabel } from "@/lib/format";
import { useAction, useApi } from "@/lib/hooks";
import type { MySlot } from "@/lib/types";

export default function AvailabilityPage() {
  const slots = useApi<MySlot[]>("/schedules/mine");
  const [confirming, setConfirming] = useState<MySlot | null>(null);
  const action = useAction();

  async function change(slot: MySlot, kind: "block" | "unblock") {
    const done = kind === "block" ? "Slot blocked." : "Slot is open again.";
    if (await action.run(() => post(`/schedules/${slot.id}/${kind}`), done)) {
      setConfirming(null);
      slots.reload();
    }
  }

  return (
    <>
      <PageHeader title="Availability" description="Block a slot when you cannot see patients, and unblock it later." />
      <Messages error={slots.error ?? action.error} notice={action.notice} />
      {confirming?.appointment && (
        <Panel title="This slot is booked">
          <p className="text-sm">
            Blocking {slotLabel(confirming)} cancels the appointment and notifies {confirming.appointment.patient.fullName}.
          </p>
          <div className="flex gap-2">
            <Button variant="destructive" disabled={action.busy} onClick={() => change(confirming, "block")}>Block and notify</Button>
            <Button variant="ghost" onClick={() => setConfirming(null)}>Keep</Button>
          </div>
        </Panel>
      )}
      <Panel>
        <DataTable
          rows={slots.data}
          empty="No slots yet. Add some on the Schedule page."
          columns={[
            ["When", (s) => slotLabel(s)],
            ["Clinic", (s) => s.clinic.name],
            ["State", (s) => (
              <Badge variant={s.status === "OPEN" ? "outline" : "secondary"}>
                {s.status === "BLOCKED" ? "Blocked" : s.appointment ? "Booked" : "Open"}
              </Badge>
            )],
            ["", (s) =>
              s.status === "BLOCKED" ? (
                <Button size="sm" variant="outline" disabled={action.busy} onClick={() => change(s, "unblock")}>Unblock</Button>
              ) : (
                <Button size="sm" variant="destructive" disabled={action.busy} onClick={() => (s.appointment ? setConfirming(s) : change(s, "block"))}>Block</Button>
              ),
            ],
          ]}
        />
      </Panel>
    </>
  );
}
