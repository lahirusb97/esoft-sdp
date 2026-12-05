import { Module } from '@nestjs/common';
import { PasswordTokensService } from './password-tokens.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [UsersService, PasswordTokensService],
  exports: [UsersService, PasswordTokensService],
})
export class UsersModule {}
