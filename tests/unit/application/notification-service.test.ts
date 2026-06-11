import { NotificationService } from '../../../src/application/services/notification-service';
import type { INotificationStrategy } from '../../../src/domain/notification';
import type { IUser } from '../../../src/domain/user';

// ─────────────────────────────────────────────────────────────
// Тесты NotificationService и стратегий.
//
// Демонстрирует:
//   OCP — добавление нового канала не требует изменений в сервисе
//   LSP — все стратегии взаимозаменяемы
//   DIP — сервис зависит от INotificationStrategy, а не от конкретных классов
// ─────────────────────────────────────────────────────────────

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    service = new NotificationService();
  });

  describe('addStrategy', () => {
    it('should register a notification strategy', () => {
      const strategy: INotificationStrategy = {
        channel: 'test',
        send: jest.fn(),
      };

      service.addStrategy(strategy);
      expect(service.getAvailableChannels()).toContain('test');
    });

    it('should register multiple strategies', () => {
      const strategies: INotificationStrategy[] = [
        { channel: 'email', send: jest.fn() },
        { channel: 'sms', send: jest.fn() },
        { channel: 'push', send: jest.fn() },
      ];

      for (const s of strategies) {
        service.addStrategy(s);
      }

      expect(service.getAvailableChannels()).toEqual(['email', 'sms', 'push']);
    });
  });

  describe('notify', () => {
    const user: IUser = {
      id: '1',
      name: 'Alice',
      email: 'alice@test.com',
      phone: '+1234',
      preferredChannel: 'email',
    };

    it('should dispatch to correct strategy based on preferredChannel', async () => {
      const emailStrategy: INotificationStrategy = {
        channel: 'email',
        send: jest.fn().mockResolvedValue(undefined),
      };
      const smsStrategy: INotificationStrategy = {
        channel: 'sms',
        send: jest.fn().mockResolvedValue(undefined),
      };

      service.addStrategy(emailStrategy);
      service.addStrategy(smsStrategy);

      await service.notify(user, 'Hello!');

      // Email strategy should be called (user.preferredChannel = 'email')
      expect(emailStrategy.send).toHaveBeenCalledWith(
        'alice@test.com',
        'Hello!',
      );
      expect(smsStrategy.send).not.toHaveBeenCalled();
    });

    it('should throw when no strategy for user channel', async () => {
      // No strategies registered
      await expect(service.notify(user, 'Hello')).rejects.toThrow(
        'No notification strategy for channel: email',
      );
    });

    it('should record notification in history', async () => {
      const strategy: INotificationStrategy = {
        channel: 'email',
        send: jest.fn().mockResolvedValue(undefined),
      };
      service.addStrategy(strategy);

      const payload = await service.notify(user, 'Test message');

      expect(payload.userId).toBe('1');
      expect(payload.channel).toBe('email');
      expect(payload.message).toBe('Test message');
      expect(payload.sentAt).toBeInstanceOf(Date);
    });
  });

  describe('getHistory', () => {
    it('should return notifications filtered by userId', async () => {
      const strategy: INotificationStrategy = {
        channel: 'email',
        send: jest.fn().mockResolvedValue(undefined),
      };
      service.addStrategy(strategy);

      const user1: IUser = {
        id: '1',
        name: 'A',
        email: 'a@t.com',
        phone: '1',
        preferredChannel: 'email',
      };
      const user2: IUser = {
        id: '2',
        name: 'B',
        email: 'b@t.com',
        phone: '2',
        preferredChannel: 'email',
      };

      await service.notify(user1, 'Msg 1');
      await service.notify(user2, 'Msg 2');
      await service.notify(user1, 'Msg 3');

      expect(service.getHistory('1')).toHaveLength(2);
      expect(service.getHistory('2')).toHaveLength(1);
    });
  });

  describe('OCP demonstration', () => {
    it('should work with a new strategy type without code changes', async () => {
      // Simulate adding a new "slack" strategy — OCP: open for extension
      const slackStrategy: INotificationStrategy = {
        channel: 'slack',
        send: jest.fn().mockResolvedValue(undefined),
      };

      service.addStrategy(slackStrategy);

      const slackUser: IUser = {
        id: '3',
        name: 'SlackUser',
        email: 's@t.com',
        phone: '3',
        preferredChannel: 'slack' as any,
      };

      const payload = await service.notify(slackUser, 'Slack message');

      expect(slackStrategy.send).toHaveBeenCalledWith('s@t.com', 'Slack message');
      expect(payload.channel).toBe('slack');
    });
  });
});
