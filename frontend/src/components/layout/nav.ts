import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  ChartColumn,
  History,
  LayoutDashboard,
  LifeBuoy,
  ScrollText,
  Search,
  Stethoscope,
  UserRound,
  Users,
  Briefcase,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";

type Item = [href: string, text: string, icon: LucideIcon];

export const areas: Record<Role, string> = {
  PATIENT: "/patient",
  DOCTOR: "/doctor",
  RECEPTIONIST: "/reception",
  ADMIN: "/admin",
};

export const roleNames: Record<Role, string> = {
  PATIENT: "Patient",
  DOCTOR: "Doctor",
  RECEPTIONIST: "Receptionist",
  ADMIN: "Administrator",
};

const pages: Record<Role, Item[]> = {
  PATIENT: [
    ["/patient/dashboard", "Dashboard", LayoutDashboard],
    ["/patient/search", "Find care", Search],
    ["/patient/book", "Book", CalendarCheck],
    ["/patient/appointments", "Appointments", CalendarDays],
    ["/patient/history", "History", History],
    ["/patient/support", "Support", LifeBuoy],
  ],
  DOCTOR: [
    ["/doctor/dashboard", "Dashboard", LayoutDashboard],
    ["/doctor/schedule", "Schedule", CalendarDays],
    ["/doctor/availability", "Availability", CalendarOff],
    ["/doctor/appointments", "Appointments", History],
  ],
  RECEPTIONIST: [
    ["/reception/dashboard", "Dashboard", LayoutDashboard],
    ["/reception/patients", "Patients", Users],
    ["/reception/book", "Book for patient", CalendarCheck],
    ["/reception/appointments", "Appointments", CalendarDays],
  ],
  ADMIN: [
    ["/admin/dashboard", "Dashboard", LayoutDashboard],
    ["/admin/users", "Users", Users],
    ["/admin/doctors", "Doctors", Stethoscope],
    ["/admin/clinics", "Clinics", Building2],
    ["/admin/services", "Services", Briefcase],
    ["/admin/tickets", "Support tickets", LifeBuoy],
    ["/admin/reports", "Reports", ChartColumn],
    ["/admin/audit", "Audit log", ScrollText],
  ],
};

export const navFor = (role: Role): Item[] => [
  ...pages[role],
  ["/notifications", "Notifications", Bell],
  ["/profile", "Profile", UserRound],
];
