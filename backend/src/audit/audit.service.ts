import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity.js';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog) private readonly logs: Repository<AuditLog>,
  ) {}

  async record(
    userId: string | null,
    action: string,
    entityType: string | null = null,
    entityId: string | null = null,
    ipAddress: string | null = null,
  ): Promise<void> {
    await this.logs.insert({
      user: userId ? { id: userId } : null,
      action,
      entityType,
      entityId,
      ipAddress,
    });
  }

  list() {
    return this.logs.find({
      relations: { user: true },
      order: { timestamp: 'DESC' },
      take: 200,
    });
  }
}
