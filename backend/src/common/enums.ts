export enum Role {
  PATIENT = 'PATIENT',
  DOCTOR = 'DOCTOR',
  RECEPTIONIST = 'RECEPTIONIST',
  ADMIN = 'ADMIN',
}
export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED',
}
export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}
export enum AdminLevel {
  STANDARD = 'STANDARD',
  SUPER = 'SUPER',
}
export enum ConsultationType {
  IN_PERSON = 'IN_PERSON',
  ONLINE = 'ONLINE',
}
export enum ScheduleStatus {
  OPEN = 'OPEN',
  BLOCKED = 'BLOCKED',
  CANCELLED = 'CANCELLED',
}
export enum AppointmentStatus {
  BOOKED = 'BOOKED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
  NO_SHOW = 'NO_SHOW',
}
export enum TicketType {
  COMPLAINT = 'COMPLAINT',
  INQUIRY = 'INQUIRY',
  FEEDBACK = 'FEEDBACK',
}
export enum TicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
}
export enum NotificationType {
  BOOKING = 'BOOKING',
  RESCHEDULE = 'RESCHEDULE',
  CANCELLATION = 'CANCELLATION',
  SCHEDULE_CHANGE = 'SCHEDULE_CHANGE',
  REMINDER = 'REMINDER',
  TICKET = 'TICKET',
  ACCOUNT = 'ACCOUNT',
}
export enum NotificationChannel {
  EMAIL = 'EMAIL',
}
export enum NotificationStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}
