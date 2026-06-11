import type { INotificationStrategy } from '../../domain/notification';
import { Injectable } from '../../core';

@Injectable()
export class PushNotificationStrategy implements INotificationStrategy {
  readonly channel = 'push';

  async send(to: string, message: string): Promise<void> {
    console.log(`🔔 [PUSH] To: ${to} | ${message}`);
  }
}
