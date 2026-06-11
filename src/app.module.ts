import 'reflect-metadata';

import { Module } from './core';
import { UserService, NotificationService } from './application/services';
import {
  EmailNotificationStrategy,
  SmsNotificationStrategy,
  PushNotificationStrategy,
} from './application/strategies';
import { InMemoryUserRepository } from './infrastructure/repositories';
import { UserController, NotificationController } from './infrastructure/controllers';
import { TelegramNotificationStrategy } from './application/strategies/telegram-notification.strategy';

// ─────────────────────────────────────────────────────────────
// AppModule — корневой модуль приложения.
//
// Связывает все слои через @Module-декоратор:
//   providers   — сервисы, стратегии, репозитории (DI-контейнер)
//   controllers — HTTP-обработчики (маршрутизатор)
//
// Это точка сборки: здесь доменные интерфейсы связываются
// с конкретными реализациями через DI.
// ─────────────────────────────────────────────────────────────
@Module({
  controllers: [UserController, NotificationController],
  providers: [
    // Сервисы
    UserService,
    NotificationService,

    // Стратегии уведомлений (OCP — добавляй новые здесь)
    EmailNotificationStrategy,
    SmsNotificationStrategy,
    PushNotificationStrategy,
    TelegramNotificationStrategy

    // Репозиторий: интерфейс → реализация (DIP)
    { provide: 'IUserRepository', useClass: InMemoryUserRepository },
  ],
})
export class AppModule {}
