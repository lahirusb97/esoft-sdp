import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { NotificationType } from '../common/enums.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PasswordToken } from './entities/password-token.entity.js';

const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

@Injectable()
export class PasswordTokensService {
  constructor(
    @InjectRepository(PasswordToken)
    private readonly tokens: Repository<PasswordToken>,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  async sendLink(userId: string, kind: 'invite' | 'reset'): Promise<void> {
    const token = randomBytes(32).toString('hex');
    const hours = kind === 'invite' ? 48 : 1;
    await this.tokens.insert({
      user: { id: userId },
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + hours * 3_600_000),
    });
    const base = this.config.get('FRONTEND_URL') ?? 'http://localhost:3000';
    await this.notifications.notify({
      userId,
      type: NotificationType.ACCOUNT,
      subject:
        kind === 'invite'
          ? 'Set up your clinic account'
          : 'Reset your password',
      message:
        kind === 'invite'
          ? `An account was created for you. Use the emailed link within ${hours} hours to set your password.`
          : `A password reset was requested. The emailed link works for ${hours} hour.`,
      secret: `${base}/reset-password?token=${token}`,
    });
  }

  /** Marks the token used and returns its owner. */
  async consume(token: string): Promise<string> {
    const match = await this.tokens.findOne({
      where: {
        tokenHash: sha256(token),
        usedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      relations: { user: true },
    });
    if (!match)
      throw new BadRequestException('This link is invalid or expired');
    const result = await this.tokens.update(
      { id: match.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    if (!result.affected) {
      throw new BadRequestException('This link was already used');
    }
    return match.user.id;
  }
}
