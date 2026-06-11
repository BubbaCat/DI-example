// ─────────────────────────────────────────────────────────────
// PRODUCTION-подход: Symbol-токены вместо строк.
//
// Показывает, как правильно делать в реальных проектах.
// ─────────────────────────────────────────────────────────────

// ─── ПРОБЛЕМА со строками ────────────────────────────────────
//
// В нашем проекте:
//   container.register({ provide: 'IUserRepository', useClass: InMemoryUserRepository });
//   constructor(@Inject('IUserRepository') repo: IUserRepository)
//
// Что если в другом модуле кто-то зарегистрирует:
//   container.register({ provide: 'IUserRepository', useClass: SomeOtherRepo });
//
// Коллизия! Строки — глобальные, любой модуль может использовать ту же строку.
// И хуже: TypeScript НЕ проверяет строки. Опечатка — и тишина:
//   @Inject('IUserReposiory')  // ← опечатка! Ошибки компиляции нет.
//

// ─── Symbol — уникальный идентификатор ───────────────────────
//
// Symbol('IUserRepository') — каждый вызов создаёт УНИКАЛЬНЫЙ Symbol.
// Даже если описание совпадает — это разные Symbol:
//
//   Symbol('foo') === Symbol('foo')  // false!
//
// Symbol.for('IUserRepository') — ГЛОБАЛЬНЫЙ Symbol.
// Один и тот же Symbol для одного и того же ключа:
//
//   Symbol.for('foo') === Symbol.for('foo')  // true!

// ─── Как правильно (production pattern) ──────────────────────

/**
 * Единое место для всех DI-токенов.
 * Аналог InversifyJS TYPES.
 *
 * Файл: src/domain/types.ts
 */
export const TYPES = {
  // User domain
  UserRepository: Symbol.for('IUserRepository'),
  CanReadUsers: Symbol.for('ICanReadUsers'),

  // Notification domain
  NotificationStrategy: Symbol.for('INotificationStrategy'),

  // Application services
  UserService: Symbol.for('UserService'),
  NotificationService: Symbol.for('NotificationService'),
} as const;

// ─── Использование в регистрации ─────────────────────────────
//
//   // app.module.ts
//   container.register({
//     provide: TYPES.UserRepository,           // Symbol — нельзя опечататься
//     useClass: InMemoryUserRepository,
//   });
//

// ─── Использование в инъекции ────────────────────────────────
//
//   @Injectable()
//   class UserService {
//     constructor(
//       @Inject(TYPES.UserRepository)          // Symbol — автодополнение в IDE!
//       private readonly repo: IUserRepository,
//     ) {}
//   }
//

// ─── Почему Symbol лучше строк — сравнение ───────────────────
//
//   ┌─────────────────┬─────────────────────┬──────────────────────┐
//   │                 │ Строка              │ Symbol               │
//   ├─────────────────┼─────────────────────┼──────────────────────┤
//   │ Уникальность    │ ❌ Коллизии возможны│ ✅ Гарантированно     │
//   │ Опечатки        │ ❌ Не ловятся       │ ✅ IDE автодополнение │
//   │                 │                     │    + TS проверяет    │
//   │ Рефакторинг     │ ❌ Find/Replace     │ ✅ Переименование    │
//   │                 │    по строке хрупко │    поля объекта      │
//   │ Отладка         │ ✅ Читаемо          │ ⚠️ Symbol.for(key)   │
//   │                 │    'IUserRepository'│    читаемо, но       │
//   │                 │                     │    Symbol() — нет    │
//   │ Tree-shaking    │ ❌ Строка в бандле  │ ✅ Symbol оптимизир. │
//   └─────────────────┴─────────────────────┴──────────────────────┘
//

// ─── ВЫВОД для лекции ────────────────────────────────────────
//
// В учебном проекте: строки ('IUserRepository') — проще объяснить.
// В production:      Symbol (TYPES.UserRepository) — безопаснее.
//
// Миграция: 1 файл (types.ts) + find/replace строки → TYPES.xxx
