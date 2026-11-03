import Link from "next/link";
import {
  Activity,
  CalendarDays,
  Clock,
  LayoutDashboard,
  LogOut,
  Stethoscope,
  Users,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const stats = [
  { label: "Today's appointments", value: "24", icon: CalendarDays },
  { label: "Patients waiting", value: "6", icon: Clock },
  { label: "Doctors on duty", value: "8", icon: Stethoscope },
  { label: "New patients this week", value: "37", icon: Users },
];

type Status = "Confirmed" | "Waiting" | "In consultation" | "Completed";

const appointments: {
  time: string;
  patient: string;
  doctor: string;
  type: string;
  status: Status;
}[] = [
  { time: "09:00", patient: "Nimal Perera", doctor: "Dr. Silva", type: "General checkup", status: "Completed" },
  { time: "09:30", patient: "Kamala Fernando", doctor: "Dr. Jayasuriya", type: "Cardiology", status: "In consultation" },
  { time: "10:00", patient: "Saman Kumara", doctor: "Dr. Silva", type: "Follow-up", status: "Waiting" },
  { time: "10:30", patient: "Dilani Wijesinghe", doctor: "Dr. Fernando", type: "Pediatrics", status: "Confirmed" },
  { time: "11:00", patient: "Ruwan Bandara", doctor: "Dr. Jayasuriya", type: "Lab review", status: "Confirmed" },
];

const statusVariant: Record<Status, "default" | "secondary" | "outline"> = {
  Confirmed: "outline",
  Waiting: "secondary",
  "In consultation": "default",
  Completed: "secondary",
};

const nav = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Appointments", icon: CalendarDays },
  { label: "Patients", icon: Users },
  { label: "Doctors", icon: Stethoscope },
];

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 flex-col border-r bg-card p-4 md:flex">
        <div className="mb-8 flex items-center gap-2 px-2 text-lg font-semibold">
          <Stethoscope className="size-5 text-primary" />
          MediCare Clinic
        </div>
        <nav className="flex-1 space-y-1">
          {nav.map(({ label, icon: Icon, active }) => (
            <Button
              key={label}
              variant={active ? "secondary" : "ghost"}
              className="w-full justify-start gap-3"
            >
              <Icon className="size-4" />
              {label}
            </Button>
          ))}
        </nav>
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "ghost" }), "justify-start gap-3")}
        >
          <LogOut className="size-4" />
          Sign out
        </Link>
      </aside>

      <div className="flex flex-1 flex-col bg-muted/30">
        <header className="flex h-16 items-center justify-between border-b bg-card px-6">
          <h1 className="text-lg font-semibold">Dashboard</h1>
          <div className="flex items-center gap-3">
            <div className="text-right text-sm">
              <p className="font-medium">Admin User</p>
              <p className="text-muted-foreground">Clinic administrator</p>
            </div>
            <Avatar>
              <AvatarFallback>AU</AvatarFallback>
            </Avatar>
          </div>
        </header>

        <main className="space-y-6 p-6">
          <div>
            <h2 className="text-2xl font-semibold">Good morning, Admin</h2>
            <p className="text-muted-foreground">Here&apos;s what&apos;s happening at the clinic today.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(({ label, value, icon: Icon }) => (
              <Card key={label}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                  <Icon className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-semibold">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <Activity className="size-4 text-primary" />
              <CardTitle>Today&apos;s appointments</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((a) => (
                    <TableRow key={a.time + a.patient}>
                      <TableCell className="font-medium">{a.time}</TableCell>
                      <TableCell>{a.patient}</TableCell>
                      <TableCell>{a.doctor}</TableCell>
                      <TableCell>{a.type}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[a.status]}>{a.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
