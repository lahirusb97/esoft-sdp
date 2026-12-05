// Response shapes: nested user rows are reduced so account internals never leak.
import type { Appointment } from '../appointments/entities/appointment.entity.js';
import type { SupportTicket } from '../tickets/entities/support-ticket.entity.js';
import type { Doctor } from '../users/entities/doctor.entity.js';
import type { Patient } from '../users/entities/patient.entity.js';

export const patientView = (p: Patient) => ({
  id: p.userId,
  fullName: p.user.fullName,
  email: p.user.email,
  phoneNumber: p.user.phoneNumber,
  dateOfBirth: p.dateOfBirth,
});

export const doctorView = (d: Doctor) => ({
  id: d.userId,
  fullName: d.user.fullName,
  specialisation: d.specialisation,
  licenseNumber: d.licenseNumber,
  clinics: d.clinics?.map((c) => ({ id: c.id, name: c.name })) ?? [],
  services:
    d.services?.map((s) => ({ id: s.id, serviceName: s.serviceName })) ?? [],
});

export const appointmentView = (a: Appointment) => ({
  id: a.id,
  status: a.status,
  bookedDate: a.bookedDate,
  reason: a.reason,
  cancelReason: a.cancelReason,
  patient: patientView(a.patient),
  doctor: {
    id: a.schedule.doctor.userId,
    fullName: a.schedule.doctor.user.fullName,
    specialisation: a.schedule.doctor.specialisation,
  },
  clinic: {
    id: a.schedule.clinic.id,
    name: a.schedule.clinic.name,
    location: a.schedule.clinic.location,
  },
  schedule: {
    id: a.schedule.id,
    date: a.schedule.date,
    startTime: a.schedule.startTime,
    endTime: a.schedule.endTime,
    consultationType: a.schedule.consultationType,
  },
  service: a.service
    ? { id: a.service.id, serviceName: a.service.serviceName }
    : null,
});

export const appointmentRelations = {
  patient: { user: true },
  schedule: { doctor: { user: true }, clinic: true },
  service: true,
} as const;

export const ticketView = (t: SupportTicket) => ({
  id: t.id,
  type: t.type,
  subject: t.subject,
  description: t.description,
  status: t.status,
  resolution: t.resolution,
  submittedDate: t.submittedDate,
  resolvedDate: t.resolvedDate,
  patient: patientView(t.patient),
  handledBy: t.admin?.user.fullName ?? null,
});
