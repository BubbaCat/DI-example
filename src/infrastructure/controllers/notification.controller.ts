import 'reflect-metadata';

import { Controller, Get, Param } from '../../core';
import { NotificationService } from '../../application/services';

// ─────────────────────────────────────────────────────────────
// NotificationController — HTTP-обработчик для /notifications.
// Демонстрирует доступ к сервису уведомлений.
// ─────────────────────────────────────────────────────────────
@Controller('/notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get('/channels')
  async getChannels(): Promise<{ channels: string[] }> {
    return { channels: this.notificationService.getAvailableChannels() };
  }

  @Get('/history/:userId')
  async getHistory(@Param('userId') userId: string): Promise<{ history: any[] }> {
    return { history: this.notificationService.getHistory(userId) };
  }
}
