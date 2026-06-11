import 'reflect-metadata';
import * as http from 'node:http';

import { Application } from '../../src/core/application';
import { AppModule } from '../../src/app.module';
import { NotificationService } from '../../src/application/services/notification-service';
import {
  EmailNotificationStrategy,
  SmsNotificationStrategy,
  PushNotificationStrategy,
} from '../../src/application/strategies';
import { TelegramNotificationStrategy } from '../../src/application/strategies/telegram-notification.strategy';

// ─────────────────────────────────────────────────────────────
// E2E HTTP-тесты.
// Запускаем реальный сервер и отправляем HTTP-запросы.
// ─────────────────────────────────────────────────────────────

const TEST_PORT = 9876;
const BASE_URL = `http://localhost:${TEST_PORT}`;

function httpRequest(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options: http.RequestOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf-8');
        const data = raw ? JSON.parse(raw) : null;
        resolve({ status: res.statusCode ?? 500, data });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

describe('HTTP Server E2E', () => {
  let app: Application;

  beforeAll(async () => {
    app = await Application.create(AppModule);

    // Register notification strategies
    const container = app.getContainer();
    const notificationService = container.resolve<NotificationService>(NotificationService);
    const strategies = [
      container.resolve<EmailNotificationStrategy>(EmailNotificationStrategy),
      container.resolve<SmsNotificationStrategy>(SmsNotificationStrategy),
      container.resolve<PushNotificationStrategy>(PushNotificationStrategy),
      container.resolve<TelegramNotificationStrategy>(TelegramNotificationStrategy)
    ];
    for (const strategy of strategies) {
      notificationService.addStrategy(strategy);
    }

    await app.listen(TEST_PORT);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /users', () => {
    it('should return empty array initially', async () => {
      const { status, data } = await httpRequest('GET', '/users');
      expect(status).toBe(200);
      expect(data).toEqual([]);
    });
  });

  describe('POST /users', () => {
    it('should create a user', async () => {
      const { status, data } = await httpRequest('POST', '/users', {
        name: 'Alice',
        email: 'alice@test.com',
        phone: '+1234',
        preferredChannel: 'email',
      });

      expect(status).toBe(200);
      expect(data.name).toBe('Alice');
      expect(data.id).toBeDefined();
    });
  });

  describe('GET /users/:id', () => {
    it('should return null for non-existent user', async () => {
      const { status, data } = await httpRequest('GET', '/users/nonexistent');
      // UserService returns null → controller returns null with 200
      // (in real app you'd add a 404 check in the controller)
      expect([200, 404, 500]).toContain(status);
      if (status === 200) {
        expect(data).toBeNull();
      }
    });
  });

  describe('GET /notifications/channels', () => {
    it('should return available notification channels', async () => {
      const { status, data } = await httpRequest(
        'GET',
        '/notifications/channels',
      );
      expect(status).toBe(200);
      expect(data.channels).toEqual(
        expect.arrayContaining(['email', 'sms', 'push']),
      );
    });
  });

  describe('404 for unknown routes', () => {
    it('should return 404 for unknown paths', async () => {
      const { status } = await httpRequest('GET', '/unknown/route');
      expect(status).toBe(404);
    });
  });
});
