import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import type { AuditQueryDto } from './dto/audit-query.dto.js';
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

  /** One page of the audit log, newest first, with optional filters. */
  async list(query: AuditQueryDto) {
    const { page, pageSize } = query;
    const qb = this.logs
      .createQueryBuilder('log')
      .leftJoin('log.user', 'user')
      .addSelect(['user.id', 'user.fullName', 'user.email', 'user.role'])
      .orderBy('log.timestamp', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);
    // Values are always passed as parameters, never joined into the SQL.
    if (query.action) {
      qb.andWhere('log.action ILIKE :action', {
        action: `%${escapeLike(query.action)}%`,
      });
    }
    if (query.user) {
      const term = `%${escapeLike(query.user)}%`;
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('user.fullName ILIKE :term', { term })
            .orWhere('user.email ILIKE :term', { term }),
        ),
      );
    }
    // Dates are whole days in the server's time zone.
    if (query.from) {
      qb.andWhere('log.timestamp >= :from', {
        from: new Date(`${query.from}T00:00:00`),
      });
    }
    if (query.to) {
      const end = new Date(`${query.to}T00:00:00`);
      end.setDate(end.getDate() + 1);
      qb.andWhere('log.timestamp < :end', { end });
    }
    const [rows, total] = await qb.getManyAndCount();
    return {
      items: rows.map((l) => ({
        id: l.id,
        timestamp: l.timestamp,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        ipAddress: l.ipAddress,
        user: l.user
          ? {
              id: l.user.id,
              fullName: l.user.fullName,
              email: l.user.email,
              role: l.user.role,
            }
          : null,
      })),
      total,
      page,
      pageSize,
    };
  }
}

/** Makes % and _ in user input match literally in an ILIKE pattern. */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);
