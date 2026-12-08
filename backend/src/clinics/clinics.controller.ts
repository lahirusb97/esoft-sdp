import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import {
  CurrentUser,
  Public,
  Roles,
  type AuthUser,
} from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { ClinicsService } from './clinics.service.js';
import { CreateClinicDto, UpdateClinicDto } from './dto/clinic.dto.js';

@Controller('clinics')
export class ClinicsController {
  constructor(
    private readonly clinics: ClinicsService,
    private readonly audit: AuditService,
  ) {}

  /** Names of open clinics, for the registration form (no login needed). */
  @Public()
  @Get('directory')
  async directory() {
    const clinics = await this.clinics.list(true);
    return clinics.map((c) => ({
      id: c.id,
      name: c.name,
      location: c.location,
    }));
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.clinics.list(user.role !== Role.ADMIN);
  }

  @Post()
  @Roles(Role.ADMIN)
  async create(@CurrentUser() actor: AuthUser, @Body() dto: CreateClinicDto) {
    const clinic = await this.clinics.create(dto);
    await this.audit.record(actor.id, 'clinic.create', 'clinic', clinic.id);
    return clinic;
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  async update(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClinicDto,
  ) {
    const clinic = await this.clinics.update(id, dto);
    await this.audit.record(actor.id, 'clinic.update', 'clinic', id);
    return clinic;
  }
}
