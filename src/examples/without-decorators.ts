// ─────────────────────────────────────────────────────────────
// ДЕМО: reflect-metadata БЕЗ декораторов.
//
// Показывает, что декораторы — просто сахар.
// Под капотом они делают ровно то, что написано ниже.
// Запустить: npx ts-node src/examples/without-decorators.ts
// ─────────────────────────────────────────────────────────────
import 'reflect-metadata';
import { Container } from '../core/di/container';

// ─────────────────────────────────────────────────────────────
// Шаг 1: Обычные классы, без единого декоратора.
// ─────────────────────────────────────────────────────────────

class Logger {
  log(msg: string): string {
    return `[LOG] ${msg}`;
  }
}

class Database {
  constructor(private logger: Logger) {}

  query(sql: string): string {
    return this.logger.log(`DB: ${sql}`);
  }
}

// У UserService «интерфейсный» параметр — без декоратора @Inject
class UserService {
  constructor(private repo: any, private logger: Logger) {}

  getUsers(): string {
    return this.repo.findAll();
  }
}

// ─────────────────────────────────────────────────────────────
// Шаг 2: Императивно проставляем метаданные.
//         Это то же самое, что делают @Injectable / @Inject.
// ─────────────────────────────────────────────────────────────

// Аналог @Injectable() — помечаем класс как управляемый контейнером
Reflect.defineMetadata('di:injectable', true, Logger);
Reflect.defineMetadata('di:injectable', true, Database);
Reflect.defineMetadata('di:injectable', true, UserService);

// Аналог emitDecoratorMetadata — указываем типы параметров конструктора.
// Без experimentalDecorators TS не сохранит их сам.
Reflect.defineMetadata('design:paramtypes', [], Logger);          // нет параметров
Reflect.defineMetadata('design:paramtypes', [Logger], Database);  // 1 параметр: Logger
Reflect.defineMetadata('design:paramtypes', [Object, Logger], UserService); // repo + logger

// Аналог @Inject('IUserRepository') на параметр 0
Reflect.defineMetadata('di:inject', { 0: 'IUserRepository' }, UserService);

// ─────────────────────────────────────────────────────────────
// Шаг 3: Регистрируем и resolve — тот же Container!
// ─────────────────────────────────────────────────────────────

const container = new Container();

container.register({ provide: Logger, useClass: Logger });
container.register({ provide: Database, useClass: Database });
container.register({ provide: UserService, useClass: UserService });

// Мок-репозиторий (вместо реального)
const mockRepo = {
  findAll: () => '[]',
};
container.register({ provide: 'IUserRepository', useValue: mockRepo });

// ─── Разрешаем ───────────────────────────────────────────────

const userService = container.resolve<UserService>(UserService);
console.log('UserService создан:', userService.constructor.name);
console.log('getUsers():', userService.getUsers());
console.log('');

// ─────────────────────────────────────────────────────────────
// ИТОГ: Container работает БЕЗ декораторов.
// Декораторы = удобный способ вызвать Reflect.defineMetadata().
// reflect-metadata  = механизм хранения.
// Декораторы        = синтаксис для вызова механизма.
// ─────────────────────────────────────────────────────────────

// Что происходит под капотом при компиляции @Injectable():
//
//   TypeScript:                   Компилируется в:
//   ┌──────────────────┐          ┌──────────────────────────────────────┐
//   │ @Injectable()    │          │ Reflect.defineMetadata(              │
//   │ class Foo {}     │    →     │   'di:injectable', true, Foo         │
//   │                  │          │ );                                   │
//   └──────────────────┘          └──────────────────────────────────────┘
//
//   @Inject('IBar')               Reflect.defineMetadata(
//   constructor(bar: IBar) {}  →    'di:inject', { 0: 'IBar' }, ctor
//                                 );
//
// emitDecoratorMetadata:          Reflect.defineMetadata(
// constructor(bar: IBar, ...)  →    'design:paramtypes', [IBar, ...], ctor
//                                 );
