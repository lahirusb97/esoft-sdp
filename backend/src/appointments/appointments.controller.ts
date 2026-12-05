import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser, Roles, type AuthUser } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { AppointmentsService } from './appointments.service.js';
import {
  AppointmentQueryDto,
  BookDto,
  CancelDto,
  OutcomeDto,
  RescheduleDto,
} from './dto/appointment.dto.js';

@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly appointments: AppointmentsService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: AppointmentQueryDto) {
    return this.appointments.list(user, query);
  }

  @Post()
  @Roles(Role.PATIENT, Role.RECEPTIONIST)
  async book(@CurrentUser() user: AuthUser, @Body() dto: BookDto) {
    const result = await this.appointments.book(user, dto);
    await this.audit.record(
      user.id,
      'appointment.book',
      'appointment',
      result.id,
    );
    return result;
  }

  @Post(':id/reschedule')
  @HttpCode(200)
  @Roles(Role.PATIENT, Role.RECEPTIONIST)
  async reschedule(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RescheduleDto,
  ) {
    const result = await this.appointments.reschedule(user, id, dto);
    await this.audit.record(
      user.id,
      'appointment.reschedule',
      'appointment',
      id,
    );
    return result;
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @Roles(Role.PATIENT, Role.RECEPTIONIST)
  async cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelDto,
  ) {
    const result = await this.appointments.cancel(user, id, dto);
    await this.audit.record(user.id, 'appointment.cancel', 'appointment', id);
    return result;
  }

  @Post(':id/outcome')
  @HttpCode(200)
  @Roles(Role.DOCTOR, Role.RECEPTIONIST)
  async outcome(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: OutcomeDto,
  ) {
    const result = await this.appointments.outcome(user, id, dto);
    await this.audit.record(
      user.id,
      `appointment.${dto.status.toLowerCase()}`,
      'appointment',
      id,
    );
    return result;
  }
}
