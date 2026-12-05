import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Not } from 'typeorm';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { Clinic } from '../clinics/entities/clinic.entity.js';
import type { AuthUser } from '../common/decorators.js';
import { AppointmentStatus, Role, TicketStatus } from '../common/enums.js';
import { today } from '../common/time.js';
import { SupportTicket } from '../tickets/entities/support-ticket.entity.js';
import { Doctor } from '../users/entities/doctor.entity.js';
import { Patient } from '../users/entities/patient.entity.js';

@Injectable()
export class DashboardService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly appointments: AppointmentsService,
  ) {}

  async summary(user: AuthUser) {
    const all = await this.appointments.list(user, {});
    const upcoming = await this.appointments.list(user, { view: 'upcoming' });
    const todays = all.filter(
      (a) =>
        a.schedule.date === today() && a.status !== AppointmentStatus.CANCELLED,
    );
    const count = (status: AppointmentStatus) =>
      all.filter((a) => a.status === status).length;
    const stat = (label: string, value: number) => ({ label, value });

    if (user.role === Role.PATIENT) {
      const open = await this.db.getRepository(SupportTicket).countBy({
        patient: { userId: user.id },
        status: Not(TicketStatus.RESOLVED),
      });
      return {
        stats: [
          stat('Upcoming appointments', upcoming.length),
          stat('Completed visits', count(AppointmentStatus.COMPLETED)),
          stat('Cancelled', count(AppointmentStatus.CANCELLED)),
          stat('Open support tickets', open),
        ],
        listTitle: 'Upcoming appointments',
        appointments: upcoming.slice(0, 10),
      };
    }
    if (user.role === Role.ADMIN) {
      return {
        stats: [
          stat("Today's appointments", todays.length),
          stat('Patients', await this.db.getRepository(Patient).count()),
          stat('Doctors', await this.db.getRepository(Doctor).count()),
          stat(
            'Active clinics',
            await this.db.getRepository(Clinic).countBy({ isActive: true }),
          ),
          stat(
            'Open support tickets',
            await this.db
              .getRepository(SupportTicket)
              .countBy({ status: Not(TicketStatus.RESOLVED) }),
          ),
        ],
        listTitle: "Today's appointments",
        appointments: todays,
      };
    }
    return {
      stats: [
        stat("Today's appointments", todays.length),
        stat('Upcoming appointments', upcoming.length),
        stat('Completed', count(AppointmentStatus.COMPLETED)),
        stat('No-shows', count(AppointmentStatus.NO_SHOW)),
      ],
      listTitle: "Today's appointments",
      appointments: todays,
    };
  }
}
