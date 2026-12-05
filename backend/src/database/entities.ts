import { Appointment } from '../appointments/entities/appointment.entity.js';
import { AuditLog } from '../audit/entities/audit-log.entity.js';
import { Clinic } from '../clinics/entities/clinic.entity.js';
import { Notification } from '../notifications/entities/notification.entity.js';
import { Schedule } from '../schedules/entities/schedule.entity.js';
import { Service } from '../services/entities/service.entity.js';
import { SupportTicket } from '../tickets/entities/support-ticket.entity.js';
import { Administrator } from '../users/entities/administrator.entity.js';
import { Doctor } from '../users/entities/doctor.entity.js';
import { PasswordToken } from '../users/entities/password-token.entity.js';
import { Patient } from '../users/entities/patient.entity.js';
import { Receptionist } from '../users/entities/receptionist.entity.js';
import { User } from '../users/entities/user.entity.js';

export const entities = [
  User,
  Patient,
  Doctor,
  Receptionist,
  Administrator,
  PasswordToken,
  Clinic,
  Service,
  Schedule,
  Appointment,
  SupportTicket,
  Notification,
  AuditLog,
];
