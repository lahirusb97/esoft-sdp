import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser, Roles, type AuthUser } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto.js';
import { ServicesService } from './services.service.js';

@Controller('services')
export class ServicesController {
  constructor(
    private readonly services: ServicesService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('search') search?: string) {
    return this.services.list(user.role !== Role.ADMIN, search);
  }

  @Post()
  @Roles(Role.ADMIN)
  async create(@CurrentUser() actor: AuthUser, @Body() dto: CreateServiceDto) {
    const service = await this.services.create(dto);
    await this.audit.record(actor.id, 'service.create', 'service', service.id);
    return service;
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  async update(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    const service = await this.services.update(id, dto);
    await this.audit.record(actor.id, 'service.update', 'service', id);
    return service;
  }
}
