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
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      {description && <p className="text-muted-foreground">{description}</p>}
    </div>
  );
}

export function Messages({ error, notice }: { error?: string; notice?: string }) {
  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {error}
      </p>
    );
  }
  if (notice) {
    return (
      <p role="status" className="rounded-lg bg-primary/10 px-3 py-2 text-sm">
        {notice}
      </p>
    );
  }
  return null;
}

export function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <Card>
      {title && (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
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
  if (!rows) return <p className="text-sm text-muted-foreground">Loading...</p>;
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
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
  );
}
