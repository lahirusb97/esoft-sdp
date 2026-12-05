import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser, Roles, type AuthUser } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { CreateTicketDto, ResolveTicketDto } from './dto/ticket.dto.js';
import { TicketsService } from './tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly tickets: TicketsService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @Roles(Role.PATIENT, Role.ADMIN)
  list(@CurrentUser() user: AuthUser) {
    return this.tickets.list(user);
  }

  @Post()
  @Roles(Role.PATIENT)
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateTicketDto) {
    const ticket = await this.tickets.create(user.id, dto);
    await this.audit.record(
      user.id,
      'ticket.create',
      'support_ticket',
      ticket.id,
    );
    return ticket;
  }

  @Post(':id/take')
  @HttpCode(200)
  @Roles(Role.ADMIN)
  take(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tickets.take(user.id, id);
  }

  @Post(':id/resolve')
  @HttpCode(200)
  @Roles(Role.ADMIN)
  async resolve(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveTicketDto,
  ) {
    const ticket = await this.tickets.resolve(user.id, id, dto.resolution);
    await this.audit.record(user.id, 'ticket.resolve', 'support_ticket', id);
    return ticket;
  }
}
