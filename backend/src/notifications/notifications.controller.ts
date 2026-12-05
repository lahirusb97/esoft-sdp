import { Controller, Get } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/decorators.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notifications.listFor(user.id);
  }
}
