import 'reflect-metadata';

import type { Provider, Token } from './types';
import { METADATA_KEYS } from './types';
import {
  isClassProvider,
  isValueProvider,
  isFactoryProvider,
} from './factory';

// ─────────────────────────────────────────────────────────────
// IoC-контейнер — ядро системы Dependency Injection.
//
// Ответственность (SRP): регистрация и разрешение зависимостей.
// Все зависимости — singleton (один экземпляр на токен).
//
// Алгоритм resolve():
//   1. Проверяем кэш → возвращаем, если есть.
//   2. Ищем Provider для токена.
//   3. ValueProvider — сразу кэшируем и возвращаем.
//   4. FactoryProvider — вызываем фабрику с inject-зависимостями.
//   5. ClassProvider:
//      a. Читаем design:paramtypes через reflect-metadata.
//      b. Проверяем @Inject() переопределения для каждого параметра.
//      c. Проверяем @Optional() — подставляем undefined, если токена нет.
//      d. Рекурсивно resolve каждый параметр.
//      e. Создаём экземпляр через new.
//      f. Кэшируем.
//   6. Циклические зависимости: отслеживаем стек разрешения.
// ─────────────────────────────────────────────────────────────
export class Container {
  private readonly instances = new Map<Token, unknown>();
  private readonly providers = new Map<Token, Provider>();

  // ─── Регистрация ────────────────────────────────────────────

  /** Зарегистрировать один или несколько провайдеров. */
  register(provider: Provider | Provider[]): void {
    const items = Array.isArray(provider) ? provider : [provider];
    for (const p of items) {
      if (this.providers.has(p.provide)) {
        throw new Error(
          `Container: token "${String(p.provide)}" is already registered`,
        );
      }
      this.providers.set(p.provide, p);
    }
  }

  // ─── Разрешение ─────────────────────────────────────────────

  /** Разрешить зависимость по токену. */
  resolve<T>(token: Token): T {
    return this._resolve<T>(token, new Set<Token>());
  }

  // ─── Внутренние методы ──────────────────────────────────────

  private _resolve<T>(token: Token, resolutionStack: Set<Token>): T {
    // 1. Кэш singleton
    if (this.instances.has(token)) {
      return this.instances.get(token) as T;
    }

    // 2. Ищем Provider
    const provider = this.providers.get(token);
    if (!provider) {
      throw new Error(
        `Container: no provider registered for token "${String(token)}"`,
      );
    }

    // 3. ValueProvider — сразу в кэш
    if (isValueProvider(provider)) {
      this.instances.set(token, provider.useValue);
      return provider.useValue as T;
    }

    // 4. FactoryProvider — вызываем фабрику
    if (isFactoryProvider(provider)) {
      const deps = (provider.inject ?? []).map((dep) =>
        this._resolve(dep, resolutionStack),
      );
      const instance = provider.useFactory(...deps) as T;
      this.instances.set(token, instance);
      return instance;
    }

    // 5. ClassProvider — создаём экземпляр с DI
    if (isClassProvider(provider)) {
      return this._createClassInstance<T>(
        token,
        provider.useClass,
        resolutionStack,
      );
    }

    throw new Error(`Container: unknown provider type for "${String(token)}"`);
  }

  private _createClassInstance<T>(
    token: Token,
    ConcreteClass: Function,
    resolutionStack: Set<Token>,
  ): T {
    // Защита от циклических зависимостей
    if (resolutionStack.has(token)) {
      const chain = [...resolutionStack, token].map(String).join(' → ');
      throw new Error(
        `Container: circular dependency detected: ${chain}`,
      );
    }
    resolutionStack.add(token);

    // Читаем типы параметров конструктора (emitDecoratorMetadata)
    const paramTypes: Function[] =
      Reflect.getMetadata(METADATA_KEYS.PARAM_TYPES, ConcreteClass) ?? [];

    // Читаем @Inject() переопределения
    const injectOverrides: Record<number, Token> =
      Reflect.getMetadata(METADATA_KEYS.INJECT, ConcreteClass) ?? {};

    // Читаем @Optional() флаги
    const optionalFlags: Record<number, boolean> =
      Reflect.getMetadata(METADATA_KEYS.OPTIONAL, ConcreteClass) ?? {};

    // Рекурсивно resolve каждый параметр
    const resolvedDeps = paramTypes.map((paramType, index) => {
      const actualToken = injectOverrides[index] ?? paramType;
      const isOptional = optionalFlags[index] === true;

      try {
        return this._resolve(actualToken, new Set(resolutionStack));
      } catch (error) {
        if (isOptional) {
          return undefined;
        }
        throw error;
      }
    });

    // Создаём экземпляр
    const instance = new (ConcreteClass as new (...args: unknown[]) => T)(
      ...resolvedDeps,
    );

    this.instances.set(token, instance);
    return instance;
  }

  // ─── Утилиты для тестирования ───────────────────────────────

  /** Проверить, зарегистрирован ли токен. */
  has(token: Token): boolean {
    return this.providers.has(token);
  }

  /** Сбросить контейнер (полезно в beforeEach тестов). */
  reset(): void {
    this.providers.clear();
    this.instances.clear();
  }

  /** Snapshot: вернуть все зарегистрированные токены (для отладки). */
  getRegisteredTokens(): Token[] {
    return Array.from(this.providers.keys());
  }
}



