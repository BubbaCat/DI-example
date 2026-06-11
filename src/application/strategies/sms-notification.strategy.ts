import type { INotificationStrategy } from '../../domain/notification';
import { Injectable } from '../../core';

@Injectable()
export class SmsNotificationStrategy implements INotificationStrategy {
  readonly channel = 'sms';

  async send(to: string, message: string): Promise<void> {
    console.log(`📱 [SMS] To: ${to} | ${message}`);
  }
}
