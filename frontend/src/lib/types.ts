export type Role = "PATIENT" | "DOCTOR" | "RECEPTIONIST" | "ADMIN";

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
}

export interface User extends SessionUser {
  phoneNumber: string | null;
  accountStatus: "ACTIVE" | "DISABLED";
  lockedUntil: string | null;
}

export interface Profile extends User {
  patient: {
    dateOfBirth: string | null;
    gender: string | null;
    address: string | null;
    apptPreferences: string | null;
    preferredClinicId: string | null;
    preferredConsultationType: ConsultationType | null;
  } | null;
}

export interface Service {
  id: string;
  serviceName: string;
  description: string | null;
  isActive: boolean;
}

export interface Clinic {
  id: string;
  name: string;
  location: string;
  contactEmail: string;
  isActive: boolean;
  services: Service[];
}

export interface Doctor {
  id: string;
  fullName: string;
  specialisation: string;
  licenseNumber: string;
  clinics: { id: string; name: string }[];
  services: { id: string; serviceName: string }[];
}

export interface Patient {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  dateOfBirth: string | null;
}

export type ConsultationType = "IN_PERSON" | "ONLINE";

export interface SlotTime {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationType: ConsultationType;
}

export interface AvailableSlot extends SlotTime {
  doctor: { id: string; fullName: string; specialisation: string };
  clinic: { id: string; name: string };
  services: { id: string; serviceName: string }[];
}

export interface MySlot extends SlotTime {
  status: "OPEN" | "BLOCKED";
  clinic: { id: string; name: string };
  appointment: { id: string; status: string; patient: Patient } | null;
}

export interface Appointment {
  id: string;
  status: "BOOKED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  reason: string | null;
  cancelReason: string | null;
  patient: Patient;
  doctor: { id: string; fullName: string; specialisation: string };
  clinic: { id: string; name: string; location: string };
  schedule: SlotTime;
  service: { id: string; serviceName: string } | null;
}

export interface Ticket {
  id: string;
  type: "COMPLAINT" | "INQUIRY" | "FEEDBACK";
  subject: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  resolution: string | null;
  submittedDate: string;
  patient: Patient;
  handledBy: string | null;
}

export interface Notification {
  id: string;
  type: string;
  message: string;
  status: "PENDING" | "SENT" | "FAILED";
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  ipAddress: string | null;
  user: { id: string; fullName: string; email: string; role: Role } | null;
}

export interface AuditPage {
  items: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
}
