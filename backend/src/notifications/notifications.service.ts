import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationStatus, NotificationType } from '../common/enums.js';
import { User } from '../users/entities/user.entity.js';
import { Notification } from './entities/notification.entity.js';
import { MailService } from './mail.service.js';

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  subject: string;
  message: string;
  appointmentId?: string;
  /** Extra text that is emailed but never stored, such as a password link. */
  secret?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notifications: Repository<Notification>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly mail: MailService,
  ) {}

  /** Never throws: a mail problem must not undo the action that caused it. */
  async notify(input: NotifyInput): Promise<void> {
    try {
      const user = await this.users.findOneByOrFail({ id: input.userId });
      const saved = await this.notifications.save(
        this.notifications.create({
          user,
          appointment: input.appointmentId
            ? { id: input.appointmentId }
            : null,
          type: input.type,
          message: input.message,
        }),
      );
      try {
        const body = [`Hello ${user.fullName},`, input.message, input.secret]
          .filter(Boolean)
          .join('\n\n');
        if (await this.mail.send(user.email, input.subject, body)) {
          await this.notifications.update(saved.id, {
            status: NotificationStatus.SENT,
            sentTime: new Date(),
          });
        }
      } catch (error) {
        this.logger.warn(`Email failed: ${(error as Error).message}`);
        await this.notifications.update(saved.id, {
          status: NotificationStatus.FAILED,
        });
      }
    } catch (error) {
      this.logger.error(`Notification failed: ${(error as Error).message}`);
    }
  }

  listFor(userId: string) {
    return this.notifications.find({
      where: { user: { id: userId } },
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }
}
