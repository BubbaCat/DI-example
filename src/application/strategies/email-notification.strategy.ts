import type { INotificationStrategy } from '../../domain/notification';
import { Injectable } from '../../core';

// ─────────────────────────────────────────────────────────────
// EmailNotificationStrategy — отправка по email.
// OCP: добавили новый канал, не меняя NotificationService.
// LSP: полностью заменяет любую другую INotificationStrategy.
// ─────────────────────────────────────────────────────────────
// @Injectable()
export class EmailNotificationStrategy implements INotificationStrategy {
  readonly channel = 'email';

  async send(to: string, message: string): Promise<void> {
    // В реальном проекте — SMTP / SendGrid / etc.
    console.log(`📧 [EMAIL] To: ${to} | ${message}`);
  }
}
