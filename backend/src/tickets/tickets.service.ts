import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../common/decorators.js';
import { NotificationType, Role, TicketStatus } from '../common/enums.js';
import { ticketView } from '../common/views.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { CreateTicketDto } from './dto/ticket.dto.js';
import { SupportTicket } from './entities/support-ticket.entity.js';

const relations = { patient: { user: true }, admin: { user: true } } as const;

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(SupportTicket)
    private readonly tickets: Repository<SupportTicket>,
    private readonly notifications: NotificationsService,
  ) {}

  async list(user: AuthUser) {
    const found = await this.tickets.find({
      where: user.role === Role.PATIENT ? { patient: { userId: user.id } } : {},
      relations,
      order: { submittedDate: 'DESC' },
    });
    return found.map(ticketView);
  }

  async create(patientId: string, dto: CreateTicketDto) {
    const saved = await this.tickets.save(
      this.tickets.create({ ...dto, patient: { userId: patientId } }),
    );
    return ticketView(await this.get(saved.id));
  }

  async take(adminId: string, id: string) {
    await this.unresolved(id);
    await this.tickets.update(id, {
      admin: { userId: adminId },
      status: TicketStatus.IN_PROGRESS,
    });
    return ticketView(await this.get(id));
  }

  async resolve(adminId: string, id: string, resolution: string) {
    const ticket = await this.unresolved(id);
    await this.tickets.update(id, {
      admin: { userId: adminId },
      status: TicketStatus.RESOLVED,
      resolution,
      resolvedDate: new Date(),
    });
    await this.notifications.notify({
      userId: ticket.patient.userId,
      type: NotificationType.TICKET,
      subject: `Resolved: ${ticket.subject}`,
      message: `Your ${ticket.type.toLowerCase()} "${ticket.subject}" was resolved: ${resolution}`,
    });
    return ticketView(await this.get(id));
  }

  private async unresolved(id: string) {
    const ticket = await this.get(id);
    if (ticket.status === TicketStatus.RESOLVED) {
      throw new BadRequestException('This ticket is already resolved');
    }
    return ticket;
  }

  private async get(id: string) {
    const ticket = await this.tickets.findOne({ where: { id }, relations });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }
}
