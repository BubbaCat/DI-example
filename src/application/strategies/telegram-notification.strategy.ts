import type { INotificationStrategy } from '../../domain/notification';
import { Injectable } from '../../core';

@Injectable()
export class TelegramNotificationStrategy implements INotificationStrategy {
  readonly channel = 'sms';
  //

  async send(to: string, message: string): Promise<void> {
    console.log(`📱 [Telegram] To: ${to} | ${message}`);
  }
}
