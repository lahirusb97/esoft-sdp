import { Controller, Get } from '@nestjs/common';
import { Roles } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { AuditService } from './audit.service.js';

@Controller('audit-logs')
@Roles(Role.ADMIN)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  list() {
    return this.audit.list();
  }
}
