import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import { AccountStatus, Role } from '../common/enums.js';
import { User } from '../users/entities/user.entity.js';
import { PasswordTokensService } from '../users/password-tokens.service.js';
import { UsersService } from '../users/users.service.js';
import type {
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto.js';

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly usersService: UsersService,
    private readonly passwordTokens: PasswordTokensService,
    private readonly audit: AuditService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto, ip: string) {
    const { password, ...profile } = dto;
    const user = await this.usersService.create(
      { ...profile, role: Role.PATIENT },
      await argon2.hash(password),
    );
    await this.audit.record(user.id, 'auth.register', 'user', user.id, ip);
    return this.session(user);
  }

  async login(dto: LoginDto, ip: string) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: dto.email.trim().toLowerCase() })
      .getOne();
    const invalid = new UnauthorizedException('Incorrect email or password');
    if (!user) throw invalid;

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw this.locked();
    }
    const ok =
      !!user.passwordHash &&
      (await argon2.verify(user.passwordHash, dto.password));
    if (!ok) {
      // Increment in the database so parallel attempts are all counted.
      await this.users.increment({ id: user.id }, 'failedLoginAttempts', 1);
      const { failedLoginAttempts } = await this.users.findOneByOrFail({
        id: user.id,
      });
      await this.audit.record(
        user.id,
        'auth.login_failed',
        'user',
        user.id,
        ip,
      );
      if (failedLoginAttempts >= MAX_FAILED_LOGINS) {
        await this.users.update(user.id, {
          failedLoginAttempts: 0,
          lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
        });
        await this.audit.record(user.id, 'auth.locked', 'user', user.id, ip);
        throw this.locked();
      }
      throw invalid;
    }
    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException('This account has been disabled');
    }
    await this.users.update(user.id, {
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
    await this.audit.record(user.id, 'auth.login', 'user', user.id, ip);
    return this.session(user);
  }

  /** Always succeeds so the response does not reveal which emails exist. */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.users.findOneBy({
      email: email.trim().toLowerCase(),
    });
    if (user && user.accountStatus === AccountStatus.ACTIVE) {
      await this.passwordTokens.sendLink(user.id, 'reset');
    }
  }

  async resetPassword(dto: ResetPasswordDto, ip: string): Promise<void> {
    const userId = await this.passwordTokens.consume(dto.token);
    await this.users.update(userId, {
      passwordHash: await argon2.hash(dto.password),
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
    await this.audit.record(userId, 'auth.password_set', 'user', userId, ip);
  }

  private locked() {
    return new HttpException(
      `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.`,
      HttpStatus.LOCKED,
    );
  }

  private async session(user: User) {
    return {
      token: await this.jwt.signAsync({ sub: user.id }),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    };
  }
}
