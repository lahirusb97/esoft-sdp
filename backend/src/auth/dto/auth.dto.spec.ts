import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { LoginDto, RegisterDto } from './auth.dto.js';

// The same options as the global pipe in app.setup.ts.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const check = (metatype: new () => object, value: object) =>
  pipe.transform(value, { type: 'body', metatype }).then(
    () => 'accepted',
    (e: unknown) => {
      if (e instanceof BadRequestException) return 'rejected';
      throw e;
    },
  );

const valid = {
  fullName: 'Nimal Fernando',
  email: 'nimal@test.local',
  password: 'abcdefgh',
};

describe('Registration input validation (unit)', () => {
  // Boundary values for the password length (minimum 8, maximum 128).
  it.each([
    [7, 'rejected'],
    [8, 'accepted'],
    [128, 'accepted'],
    [129, 'rejected'],
  ])('password of %i characters is %s', async (length, expected) => {
    const password = 'a'.repeat(length);
    expect(await check(RegisterDto, { ...valid, password })).toBe(expected);
  });

  // Equivalence partitions for the email address.
  it.each([
    ['a valid address', 'nimal@test.local', 'accepted'],
    ['no @ sign', 'nimal.test.local', 'rejected'],
    ['no domain', 'nimal@', 'rejected'],
    ['an empty string', '', 'rejected'],
  ])('email with %s (%j) is %s', async (_label, email, expected) => {
    expect(await check(RegisterDto, { ...valid, email })).toBe(expected);
  });

  it('rejects an empty or missing name', async () => {
    expect(await check(RegisterDto, { ...valid, fullName: '' })).toBe(
      'rejected',
    );
    const { fullName: _omit, ...noName } = valid;
    expect(await check(RegisterDto, noName)).toBe('rejected');
  });

  it('rejects a name longer than 120 characters', async () => {
    expect(
      await check(RegisterDto, { ...valid, fullName: 'n'.repeat(120) }),
    ).toBe('accepted');
    expect(
      await check(RegisterDto, { ...valid, fullName: 'n'.repeat(121) }),
    ).toBe('rejected');
  });

  it('rejects any attempt to choose a role or set unknown fields', async () => {
    expect(await check(RegisterDto, { ...valid, role: 'ADMIN' })).toBe(
      'rejected',
    );
    expect(await check(RegisterDto, { ...valid, isAdmin: true })).toBe(
      'rejected',
    );
  });

  it('rejects a script in a field of the wrong type', async () => {
    expect(
      await check(LoginDto, { email: 'a@b.co', password: { $ne: null } }),
    ).toBe('rejected');
  });
});
