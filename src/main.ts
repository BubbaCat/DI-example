import 'reflect-metadata';

import { Application } from './core';
import { AppModule } from './app.module';
import { NotificationService } from './application/services';
import {
  EmailNotificationStrategy,
  SmsNotificationStrategy,
  PushNotificationStrategy,
} from './application/strategies';
import { TelegramNotificationStrategy } from './application/strategies/telegram-notification.strategy';

// ─────────────────────────────────────────────────────────────
// Точка входа — bootstrap приложения.
//
// Application.create() обходит дерево модулей,
// регистрирует провайдеры в IoC-контейнере,
// создаёт контроллеры и биндит маршруты.
//
// После bootstrap дополнительно инициализируем стратегии
// уведомлений в NotificationService (показывает, что DI
// позволяет получать экземпляры из контейнера и работать с ними).
// ─────────────────────────────────────────────────────────────
async function bootstrap(): Promise<void> {
  const app = await Application.create(AppModule);

  // Достаём NotificationService из контейнера и регистрируем стратегии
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

  const PORT = 3000;
  await app.listen(PORT);

  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Routes:`);
  console.log(`   GET    /users`);
  console.log(`   GET    /users/:id`);
  console.log(`   POST   /users`);
  console.log(`   POST   /users/:id/notify`);
  console.log(`   DELETE /users/:id`);
  console.log(`   GET    /notifications/channels`);
  console.log(`   GET    /notifications/history/:userId`);
  console.log();
}

bootstrap().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
