"use client";

import { DataTable, Messages, PageHeader, Panel } from "@/components/shared/page";
import { Badge } from "@/components/ui/badge";
import { label } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Notification } from "@/lib/types";

export default function NotificationsPage() {
  const { data, error } = useApi<Notification[]>("/notifications");
  return (
    <>
      <PageHeader title="Notifications" />
      <Messages error={error} />
      <Panel>
        <DataTable
          rows={data}
          empty="No notifications yet."
          columns={[
            ["Received", (n) => new Date(n.createdAt).toLocaleString()],
            ["Type", (n) => label(n.type)],
            ["Message", (n) => n.message],
            ["Email", (n) => <Badge variant="secondary">{label(n.status)}</Badge>],
          ]}
        />
      </Panel>
    </>
  );
}
