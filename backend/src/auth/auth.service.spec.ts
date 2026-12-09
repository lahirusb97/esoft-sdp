import { HttpStatus, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountStatus, Role } from '../common/enums.js';
import {
  AuthService,
  LOCK_MINUTES,
  MAX_FAILED_LOGINS,
} from './auth.service.js';

const PASSWORD = 'correct-horse-battery';

/** A login result: the error thrown, or the session returned. */
const attempt = (p: Promise<unknown>) =>
  p.then(
    (session) => ({ session, error: undefined as unknown }),
    (error: unknown) => ({ session: undefined, error }),
  );

describe('AuthService (unit)', () => {
  let user: Record<string, unknown>;
  let users: Record<string, ReturnType<typeof vi.fn>>;
  let audit: { record: ReturnType<typeof vi.fn> };
  let passwordTokens: { sendLink: ReturnType<typeof vi.fn> };
  let service: AuthService;
  let getOne: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    user = {
      id: 'u1',
      email: 'patient@test.local',
      fullName: 'Test Patient',
      role: Role.PATIENT,
      accountStatus: AccountStatus.ACTIVE,
      passwordHash: await argon2.hash(PASSWORD),
      failedLoginAttempts: 0,
      lockedUntil: null,
    };
    getOne = vi.fn(async () => user);
    const qb = {
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getOne,
    };
    users = {
      createQueryBuilder: vi.fn(() => qb),
      // The service increments in the database, then reads the new value.
      increment: vi.fn(async () => {
        user.failedLoginAttempts = (user.failedLoginAttempts as number) + 1;
      }),
      findOneByOrFail: vi.fn(async () => ({ ...user })),
      findOneBy: vi.fn(async () => user),
      update: vi.fn(async (_id: string, patch: Record<string, unknown>) => {
        Object.assign(user, patch);
      }),
    };
    audit = { record: vi.fn() };
    passwordTokens = { sendLink: vi.fn() };
    const jwt = { signAsync: vi.fn(async () => 'signed-token') };
    service = new AuthService(
      users as never,
      {} as never,
      passwordTokens as never,
      audit as never,
      jwt as never,
    );
  });

  const login = (password: string, email = 'patient@test.local') =>
    attempt(service.login({ email, password }, '127.0.0.1'));

  it('returns a session and clears the failure counter on a correct password', async () => {
    user.failedLoginAttempts = 3;
    const { session, error } = await login(PASSWORD);
    expect(error).toBeUndefined();
    expect(session).toMatchObject({
      token: 'signed-token',
      user: { id: 'u1', role: Role.PATIENT },
    });
    expect(user.failedLoginAttempts).toBe(0);
    expect(audit.record).toHaveBeenCalledWith(
      'u1',
      'auth.login',
      'user',
      'u1',
      '127.0.0.1',
    );
  });

  it('gives the same message for an unknown email and a wrong password', async () => {
    const wrong = await login('wrong-password');
    getOne.mockResolvedValueOnce(null);
    const unknown = await login(PASSWORD, 'nobody@test.local');
    expect(wrong.error).toBeInstanceOf(UnauthorizedException);
    expect(unknown.error).toBeInstanceOf(UnauthorizedException);
    expect((unknown.error as Error).message).toBe(
      (wrong.error as Error).message,
    );
  });

  // Boundary values around the limit of five failed attempts (Security Requirement 3).
  it(`does not lock after ${MAX_FAILED_LOGINS - 1} failures`, async () => {
    for (let i = 0; i < MAX_FAILED_LOGINS - 1; i++)
      await login('wrong-password');
    expect(user.lockedUntil).toBeNull();
    expect((await login(PASSWORD)).error).toBeUndefined();
  });

  it(`locks for ${LOCK_MINUTES} minutes on failure number ${MAX_FAILED_LOGINS}`, async () => {
    let last;
    for (let i = 0; i < MAX_FAILED_LOGINS; i++)
      last = await login('wrong-password');
    expect((last!.error as { getStatus(): number }).getStatus()).toBe(
      HttpStatus.LOCKED,
    );
    const minutes =
      ((user.lockedUntil as Date).getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(LOCK_MINUTES - 0.1);
    expect(minutes).toBeLessThanOrEqual(LOCK_MINUTES);
    expect(audit.record).toHaveBeenCalledWith(
      'u1',
      'auth.locked',
      'user',
      'u1',
      '127.0.0.1',
    );
  });

  it('refuses even the correct password while the account is locked', async () => {
    user.lockedUntil = new Date(Date.now() + 60_000);
    const { error } = await login(PASSWORD);
    expect((error as { getStatus(): number }).getStatus()).toBe(
      HttpStatus.LOCKED,
    );
  });

  it('accepts the correct password once the lock has expired', async () => {
    user.lockedUntil = new Date(Date.now() - 1_000);
    expect((await login(PASSWORD)).error).toBeUndefined();
  });

  it('refuses a disabled account with the correct password', async () => {
    user.accountStatus = AccountStatus.DISABLED;
    const { error } = await login(PASSWORD);
    expect(error).toBeInstanceOf(UnauthorizedException);
    expect(audit.record).not.toHaveBeenCalledWith(
      'u1',
      'auth.login',
      'user',
      'u1',
      '127.0.0.1',
    );
  });

  it('does not reveal whether an email is registered when a reset is requested', async () => {
    users.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.forgotPassword('nobody@test.local'),
    ).resolves.toBeUndefined();
    expect(passwordTokens.sendLink).not.toHaveBeenCalled();
    await expect(
      service.forgotPassword('  Patient@Test.local '),
    ).resolves.toBeUndefined();
    expect(users.findOneBy).toHaveBeenLastCalledWith({
      email: 'patient@test.local',
    });
    expect(passwordTokens.sendLink).toHaveBeenCalledWith('u1', 'reset');
  });
});
