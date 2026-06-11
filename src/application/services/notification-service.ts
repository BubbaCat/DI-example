import 'reflect-metadata';

import type { INotificationStrategy, NotificationPayload } from '../../domain/notification';
import type { IUser } from '../../domain/user';
import { Injectable } from '../../core';

// ─────────────────────────────────────────────────────────────
// NotificationService — диспетчер уведомлений.
//
// SRP: единственная ответственность — отправлять уведомления
//      пользователю через его предпочитаемый канал.
//
// OCP: не нужно менять этот класс при добавлении нового канала.
//      Новая стратегия просто регистрируется через addStrategy().
//
// DIP: зависит от абстракции INotificationStrategy,
//      а не от конкретных EmailNotificationStrategy и т.д.
// ─────────────────────────────────────────────────────────────
@Injectable()
export class NotificationService {
  private readonly strategies = new Map<string, INotificationStrategy>();
  private readonly history: NotificationPayload[] = [];

  /** Зарегистрировать стратегию уведомлений. */
  addStrategy(strategy: INotificationStrategy): void {
    this.strategies.set(strategy.channel, strategy);
  }

  /** Отправить уведомление пользователю через предпочитаемый канал. */
  async notify(user: IUser, message: string): Promise<NotificationPayload> {
    const strategy = this.strategies.get(user.preferredChannel);

    if (!strategy) {
      throw new Error(
        `No notification strategy for channel: ${user.preferredChannel}`,
      );
    }

    // Определяем адрес получателя по каналу
    const recipient = this.getRecipient(user, user.preferredChannel);

    await strategy.send(recipient, message);

    const payload: NotificationPayload = {
      userId: user.id,
      channel: user.preferredChannel,
      message,
      sentAt: new Date(),
    };

    this.history.push(payload);
    return payload;
  }

  /** Получить историю уведомлений пользователя. */
  getHistory(userId: string): NotificationPayload[] {
    return this.history.filter((p) => p.userId === userId);
  }

  /** Получить все зарегистрированные каналы. */
  getAvailableChannels(): string[] {
    return Array.from(this.strategies.keys());
  }

  private getRecipient(user: IUser, channel: string): string {
    switch (channel) {
      case 'email':
        return user.email;
      case 'sms':
        return user.phone;
      case 'push':
        return user.id;
      default:
        return user.email;
    }
  }
}
