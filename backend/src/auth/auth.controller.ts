import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle, ThrottlerGuard } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import {
  ClientIp,
  CurrentUser,
  Public,
  type AuthUser,
} from '../common/decorators.js';
import { AUTH_COOKIE } from '../common/guards.js';
import { AuthService } from './auth.service.js';
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto.js';

const SESSION_HOURS = 8;

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @ClientIp() ip: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.setSession(res, await this.auth.register(dto, ip));
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @ClientIp() ip: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.setSession(res, await this.auth.login(dto, ip));
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(AUTH_COOKIE, cookieOptions());
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(204)
  async forgot(@Body() dto: ForgotPasswordDto) {
    await this.auth.forgotPassword(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(204)
  async reset(@Body() dto: ResetPasswordDto, @ClientIp() ip: string) {
    await this.auth.resetPassword(dto, ip);
  }

  // Called on every page load, so it is not rate limited.
  @SkipThrottle({ auth: true })
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  private setSession(
    res: Response,
    session: Awaited<ReturnType<AuthService['login']>>,
  ) {
    res.cookie(AUTH_COOKIE, session.token, {
      ...cookieOptions(),
      maxAge: SESSION_HOURS * 3_600_000,
    });
    return session.user;
  }
}
