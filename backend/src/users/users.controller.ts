import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { CurrentUser, Roles, type AuthUser } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { patientView } from '../common/views.js';
import {
  CreateUserDto,
  ProfileDto,
  UpdateUserDto,
  WalkInDto,
} from './dto/users.dto.js';
import { UsersService } from './users.service.js';

@Controller()
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly audit: AuditService,
  ) {}

  @Get('profile')
  profile(@CurrentUser() user: AuthUser) {
    return this.users.profile(user.id);
  }

  @Patch('profile')
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: ProfileDto) {
    return this.users.updateProfile(user.id, dto);
  }

  @Get('patients')
  @Roles(Role.RECEPTIONIST, Role.ADMIN)
  async patients(@Query('search') search?: string) {
    return (await this.users.searchPatients(search)).map(patientView);
  }

  @Post('patients')
  @Roles(Role.RECEPTIONIST, Role.ADMIN)
  async walkIn(@CurrentUser() actor: AuthUser, @Body() dto: WalkInDto) {
    const user = await this.users.registerWalkIn(dto);
    await this.audit.record(actor.id, 'patient.walk_in', 'user', user.id);
    return this.users.get(user.id);
  }

  @Get('users')
  @Roles(Role.ADMIN)
  list(
    @Query('role', new ParseEnumPipe(Role, { optional: true })) role?: Role,
    @Query('search') search?: string,
  ) {
    return this.users.list(role, search);
  }

  @Post('users')
  @Roles(Role.ADMIN)
  async create(@CurrentUser() actor: AuthUser, @Body() dto: CreateUserDto) {
    const user = await this.users.invite(dto);
    await this.audit.record(actor.id, 'user.create', 'user', user.id);
    return this.users.get(user.id);
  }

  @Patch('users/:id')
  @Roles(Role.ADMIN)
  async update(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    const user = await this.users.update(actor.id, id, dto);
    await this.audit.record(actor.id, 'user.update', 'user', id);
    return user;
  }

  @Post('users/:id/unlock')
  @Roles(Role.ADMIN)
  async unlock(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const user = await this.users.unlock(id);
    await this.audit.record(actor.id, 'user.unlock', 'user', id);
    return user;
  }
}
