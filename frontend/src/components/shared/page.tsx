import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="space-y-1">
      <h2 className="text-2xl font-semibold tracking-[-0.025em] text-slate-900">{title}</h2>
      {description && <p className="text-sm text-slate-600">{description}</p>}
    </div>
  );
}

export function Messages({ error, notice }: { error?: string; notice?: string }) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-sm text-red-800"
      >
        <AlertCircle className="size-4 shrink-0 text-red-600" aria-hidden="true" />
        <span>{error}</span>
      </div>
    );
  }
  if (notice) {
    return (
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50/90 px-3.5 py-2.5 text-sm text-teal-900"
      >
        <CheckCircle2 className="size-4 shrink-0 text-teal-700" aria-hidden="true" />
        <span>{notice}</span>
      </div>
    );
  }
  return null;
}

export function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <Card>
      {title && (
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-base font-semibold tracking-tight text-slate-900">
            {title}
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  empty = "Nothing to show yet.",
}: {
  rows: T[] | undefined;
  columns: [string, (row: T) => React.ReactNode][];
  empty?: string;
}) {
  if (!rows) return <p className="text-sm text-slate-500">Loading...</p>;
  if (!rows.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center text-sm text-slate-500">
        {empty}
      </p>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map(([title]) => (
              <TableHead key={title}>{title}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              {columns.map(([title, cell]) => (
                <TableCell key={title} className="align-top whitespace-normal">
                  {cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
