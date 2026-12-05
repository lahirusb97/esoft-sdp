import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser, Roles, type AuthUser } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { UpdateDoctorDto } from '../users/dto/users.dto.js';
import { DoctorsService } from './doctors.service.js';

@Controller('doctors')
export class DoctorsController {
  constructor(
    private readonly doctors: DoctorsService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('search') search?: string,
    @Query('clinicId') clinicId?: string,
    @Query('serviceId') serviceId?: string,
  ) {
    return this.doctors.list(
      { search, clinicId, serviceId },
      user.role !== Role.ADMIN,
    );
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  async update(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDoctorDto,
  ) {
    const doctor = await this.doctors.update(id, dto);
    await this.audit.record(actor.id, 'doctor.update', 'doctor', id);
    return doctor;
  }
}
