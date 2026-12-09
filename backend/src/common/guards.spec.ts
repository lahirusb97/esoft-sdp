import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IS_PUBLIC, ROLES } from './decorators.js';
import { AccountStatus, Role } from './enums.js';
import { AUTH_COOKIE, AuthGuard } from './guards.js';

describe('AuthGuard (unit)', () => {
  let meta: Record<string, unknown>;
  let account: Record<string, unknown> | null;
  let req: { cookies: Record<string, string>; user?: unknown };
  let guard: AuthGuard;

  const ctx = () =>
    ({
      getHandler: () => 'handler',
      getClass: () => 'class',
      switchToHttp: () => ({ getRequest: () => req }),
    }) as never;
  const run = () => guard.canActivate(ctx());

  beforeEach(() => {
    meta = {};
    account = {
      id: 'u1',
      role: Role.PATIENT,
      fullName: 'P',
      email: 'p@test.local',
      accountStatus: AccountStatus.ACTIVE,
    };
    req = { cookies: { [AUTH_COOKIE]: 'good-token' } };
    const reflector = { getAllAndOverride: vi.fn((key: string) => meta[key]) };
    const jwt = {
      verifyAsync: vi.fn(async (token: string) => {
        if (token !== 'good-token') throw new Error('invalid signature');
        return { sub: 'u1' };
      }),
    };
    const users = { findOneBy: vi.fn(async () => account) };
    guard = new AuthGuard(reflector as never, jwt as never, users as never);
  });

  it('lets anyone reach a public route', async () => {
    meta[IS_PUBLIC] = true;
    req.cookies = {};
    await expect(run()).resolves.toBe(true);
  });

  it('refuses a request without a session cookie', async () => {
    req.cookies = {};
    await expect(run()).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses a forged or expired token', async () => {
    req.cookies = { [AUTH_COOKIE]: 'forged-token' };
    await expect(run()).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses a valid token for a disabled or deleted account', async () => {
    account!.accountStatus = AccountStatus.DISABLED;
    await expect(run()).rejects.toBeInstanceOf(UnauthorizedException);
    account = null;
    await expect(run()).rejects.toBeInstanceOf(UnauthorizedException);
  });

  // Decision table: the role of the user against the roles allowed for the route.
  it.each([
    [Role.PATIENT, [Role.ADMIN], 'forbidden'],
    [Role.DOCTOR, [Role.ADMIN], 'forbidden'],
    [Role.RECEPTIONIST, [Role.PATIENT, Role.DOCTOR], 'forbidden'],
    [Role.ADMIN, [Role.ADMIN], 'allowed'],
    [Role.RECEPTIONIST, [Role.PATIENT, Role.RECEPTIONIST], 'allowed'],
    [Role.DOCTOR, undefined, 'allowed'],
  ])('a %s on a route for %j is %s', async (role, roles, expected) => {
    account!.role = role;
    meta[ROLES] = roles;
    if (expected === 'allowed') await expect(run()).resolves.toBe(true);
    else await expect(run()).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('attaches only the safe user fields to the request', async () => {
    await run();
    expect(req.user).toEqual({
      id: 'u1',
      role: Role.PATIENT,
      fullName: 'P',
      email: 'p@test.local',
    });
  });
});
