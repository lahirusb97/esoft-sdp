import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser, Roles, type AuthUser } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import {
  CreateScheduleDto,
  SlotQueryDto,
  UpdateScheduleDto,
} from './dto/schedule.dto.js';
import { SchedulesService } from './schedules.service.js';

@Controller('schedules')
export class SchedulesController {
  constructor(
    private readonly schedules: SchedulesService,
    private readonly audit: AuditService,
  ) {}

  @Get('available')
  available(@Query() query: SlotQueryDto) {
    return this.schedules.available(query);
  }

  @Get('mine')
  @Roles(Role.DOCTOR)
  mine(@CurrentUser() user: AuthUser, @Query('from') from?: string) {
    return this.schedules.mine(
      user.id,
      from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : undefined,
    );
  }

  @Post()
  @Roles(Role.DOCTOR)
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateScheduleDto) {
    const slot = await this.schedules.create(user.id, dto);
    await this.audit.record(user.id, 'schedule.create', 'schedule', slot.id);
    return { id: slot.id };
  }

  @Patch(':id')
  @Roles(Role.DOCTOR)
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateScheduleDto,
  ) {
    const result = await this.schedules.update(user.id, id, dto);
    await this.audit.record(user.id, 'schedule.update', 'schedule', id);
    return result;
  }

  @Post(':id/block')
  @HttpCode(200)
  @Roles(Role.DOCTOR)
  async block(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.schedules.block(user.id, id);
    await this.audit.record(user.id, 'schedule.block', 'schedule', id);
    return result;
  }

  @Post(':id/unblock')
  @HttpCode(200)
  @Roles(Role.DOCTOR)
  async unblock(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.schedules.unblock(user.id, id);
    await this.audit.record(user.id, 'schedule.unblock', 'schedule', id);
    return result;
  }

  @Delete(':id')
  @Roles(Role.DOCTOR)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.schedules.remove(user.id, id);
    await this.audit.record(user.id, 'schedule.delete', 'schedule', id);
    return result;
  }
}
