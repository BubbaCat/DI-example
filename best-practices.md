# Best Practices — SOLID + DI

Best practices, демонстрируемые в проекте `mini-nest-di`.

---

## 1. Constructor Injection как основной метод DI

**Практика**: Все зависимости передаются через конструктор.

```typescript
@Injectable()
class UserService {
  constructor(
    @Inject('IUserRepository') private readonly repo: IUserRepository,
    private readonly notificationService: NotificationService,
  ) {}
}
```

**Почему**: Зависимости видны в сигнатуре конструктора → нельзя забыть → проще тестировать → immutable (`readonly`).

---

## 2. Программирование через интерфейсы, а не реализации

**Практика**: Доменный слой определяет интерфейсы, инфраструктура — реализации.

```typescript
// domain/user-repository.interface.ts — ЧТО нужно
interface IUserRepository {
  findById(id: string): Promise<IUser | null>;
  save(user: IUser): Promise<void>;
}

// infrastructure/in-memory-user-repository.ts — КАК реализовано
class InMemoryUserRepository implements IUserRepository { ... }
```

**Почему**: Замена реализации (InMemory → Postgres) не требует изменений в бизнес-логике.

---

## 3. Луковичная архитектура с зависимостями внутрь

**Практика**: Стрелки зависимостей направлены к центру.

```
Infrastructure → Application → Domain
```

- **Domain** (`src/domain/`): интерфейсы и сущности. Не импортирует другие слои.
- **Application** (`src/application/`): бизнес-логика. Импортирует только `domain/`.
- **Infrastructure** (`src/infrastructure/`): реализации. Импортирует `application/` и `domain/`.

**Почему**: Домен стабильнее всего. Инфраструктура меняется чаще всего (смена БД, API). Стрелки внутрь защищают ядро.

---

## 4. Strategy Pattern для Open/Closed

**Практика**: Новое поведение = новый класс, реализующий интерфейс.

```typescript
// Добавить Slack — создать файл, не трогать NotificationService
@Injectable()
class SlackNotificationStrategy implements INotificationStrategy {
  readonly channel = 'slack';
  async send(to: string, message: string): Promise<void> { ... }
}
```

**Почему**: Код добавляется, а не изменяется. Меньше регрессионных багов.

---

## 5. Один файл — одна ответственность

**Практика**: Каждый файл содержит один класс/интерфейс.

```
container.ts       → Container
router.ts          → Router
email-notification.strategy.ts → EmailNotificationStrategy
```

**Почему**: Проще найти нужный код. Проще ревьюить. Меньше merge-конфликтов.

---

## 6. Явное объявление зависимостей

**Практика**: Никаких `require()` или `import` внутри методов. Все зависимости — в конструкторе.

```typescript
// ПЛОХО
class UserService {
  createUser(data) {
    const db = require('./database'); // скрытая зависимость
  }
}

// ХОРОШО
class UserService {
  constructor(private readonly repo: IUserRepository) {} // явная зависимость
}
```

**Почему**: Скрытые зависимости невозможно подставить в тесте.

---

## 7. Тестирование через DI-контейнер с ValueProvider

**Практика**: Моки подставляются как value providers.

```typescript
const mockRepo = {
  findById: jest.fn().mockResolvedValue(null),
  save: jest.fn(),
};

container.register({ provide: 'IUserRepository', useValue: mockRepo });
```

**Почему**: Тестируемый класс не знает, что его зависимости — моки. Чистый unit-тест.

---

## 8. Декораторы для декларативной конфигурации

**Практика**: Метаданные через `@Injectable()`, `@Controller()`, `@Get()` вместо императивной регистрации.

```typescript
@Controller('/users')
class UserController {
  @Get('/:id')
  async getById(@Param('id') id: string): Promise<IUser> { ... }
}
```

**Почему**: Код читается как документация. Регистрация маршрутов — автоматическая.

---

## 9. Barrel exports (`index.ts`) для чистого API

**Практика**: Каждый каталог содержит `index.ts` с реэкспортами.

```typescript
// src/core/index.ts — публичный API фреймворка
export { Container, Injectable, Inject, Optional } from './di';
export { Router, HttpServer } from './http';
export { Controller, Get, Post } from './controller';
export { Module } from './module';
export { Application } from './application';
```

**Почему**: Потребитель импортирует из одного места. Внутренняя структура скрыта.

---

## 10. Разделение фреймворка и приложения

**Практика**: `src/core/` — переиспользуемый фреймворк. `src/application/`, `src/infrastructure/` — конкретное приложение.

```
core/          → мини-Nest.js (можно вынести в отдельный npm-пакет)
domain/        → бизнес-правила (не зависит от фреймворка)
application/   → сервисы (зависит от domain + core декораторов)
infrastructure/→ реализации (зависит от application + domain)
```

**Почему**: Фреймворк можно переиспользовать. Бизнес-логику можно тестировать без HTTP.

---

## 11. Обработка ошибок с контекстом

**Практика**: Контейнер бросает информативные ошибки с указанием токена и цепочки.

```typescript
throw new Error(`Circular dependency: ServiceA → ServiceB → ServiceA`);
throw new Error(`No provider for token "IUserRepository"`);
```

**Почему**: Отладка DI — одна из главных болей. Информативные ошибки экономят часы.

---

## 12. Immutable данные в домене

**Практика**: Все поля интерфейсов и параметров конструктора — `readonly`.

```typescript
interface IUser {
  readonly id: string;
  readonly name: string;
}

constructor(
  @Inject('IUserRepository') private readonly repo: IUserRepository,
) {}
```

**Почему**: Предотвращает случайную мутацию. Упрощает рассуждения о состоянии.
