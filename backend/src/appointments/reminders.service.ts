import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectDataSource } from '@nestjs/typeorm';
import { Between, DataSource, IsNull } from 'typeorm';
import { AppointmentStatus, NotificationType } from '../common/enums.js';
import { describeSlot, localDate, slotStart } from '../common/time.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { Appointment } from './entities/appointment.entity.js';

/** How long before an appointment the patient is reminded. */
export const REMINDER_WINDOW_MS = 24 * 3_600_000;

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES, { name: 'appointment-reminders' })
  async run(): Promise<void> {
    const sent = await this.sendDue();
    if (sent) this.logger.log(`Sent ${sent} appointment reminder(s)`);
  }

  /**
   * Reminds patients of booked appointments that start within the next 24
   * hours. Each appointment is reminded once: the row is claimed with a
   * conditional update first, so two API instances never both send it.
   * Returns how many reminders were sent.
   */
  async sendDue(now = new Date()): Promise<number> {
    const until = new Date(now.getTime() + REMINDER_WINDOW_MS);
    const repo = this.db.getRepository(Appointment);
    const candidates = await repo.find({
      where: {
        status: AppointmentStatus.BOOKED,
        reminderSentAt: IsNull(),
        schedule: { date: Between(localDate(now), localDate(until)) },
      },
      relations: {
        patient: true,
        schedule: { doctor: { user: true }, clinic: true },
      },
    });
    let sent = 0;
    for (const a of candidates) {
      const start = slotStart(a.schedule);
      if (start <= now || start > until) continue;
      const claimed = await repo.update(
        {
          id: a.id,
          reminderSentAt: IsNull(),
          status: AppointmentStatus.BOOKED,
        },
        { reminderSentAt: now },
      );
      if (!claimed.affected) continue;
      await this.notifications.notify({
        userId: a.patient.userId,
        appointmentId: a.id,
        type: NotificationType.REMINDER,
        subject: 'Appointment reminder',
        message: `Reminder: you have an appointment on ${describeSlot(a.schedule)} with ${a.schedule.doctor.user.fullName} at ${a.schedule.clinic.name}.`,
      });
      sent++;
    }
    return sent;
  }
}
