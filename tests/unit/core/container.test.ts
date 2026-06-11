import 'reflect-metadata';

import { Container } from '../../../src/core/di/container';
import { Injectable, Inject, Optional } from '../../../src/core/di/decorators';

// ─────────────────────────────────────────────────────────────
// Тесты IoC-контейнера — ядра системы DI.
//
// Покрывают:
//   - ClassProvider: регистрация и resolve класса
//   - ValueProvider: подстановка значения (мока)
//   - FactoryProvider: фабричное создание
//   - Вложенные зависимости: A → B → C
//   - Циклические зависимости: A → B → A (должно бросить)
//   - Singleton: повторный resolve возвращает тот же объект
//   - @Inject(token): переопределение токена для параметра
//   - @Optional(): undefined при отсутствии провайдера
// ─────────────────────────────────────────────────────────────

// -- Test fixtures --

@Injectable()
class Logger {
  log(msg: string): string {
    return `[LOG] ${msg}`;
  }
}

@Injectable()
class Database {
  constructor(private readonly logger: Logger) {}
  query(sql: string): string {
    return this.logger.log(`DB: ${sql}`);
  }
}

@Injectable()
class UserService {
  constructor(
    private readonly db: Database,
    private readonly logger: Logger,
  ) {}

  getUsers(): string {
    return this.db.query('SELECT * FROM users');
  }
}

// Circular dependency fixture
@Injectable()
class ServiceA {
  constructor(_b: any) {}
}
@Injectable()
class ServiceB {
  constructor(_a: any) {}
}

// @Inject token fixture
interface IConfig {
  port: number;
}

@Injectable()
class AppServer {
  constructor(@Inject('IConfig') public readonly config: IConfig) {}
}

// @Optional fixture — @Optional works together with @Inject for interface tokens
@Injectable()
class ServiceWithOptional {
  constructor(
    private readonly logger: Logger,
    @Inject('IConfig') @Optional() private readonly config?: IConfig,
  ) {}

  getConfig(): IConfig | undefined {
    return this.config;
  }
}

// ─── Tests ────────────────────────────────────────────────────

describe('Container', () => {
  let container: Container;

  beforeEach(() => {
    container = new Container();
  });

  // ── ClassProvider ──────────────────────────────────────────

  describe('class provider', () => {
    it('should resolve a simple class', () => {
      container.register({ provide: Logger, useClass: Logger });
      const logger = container.resolve<Logger>(Logger);
      expect(logger).toBeInstanceOf(Logger);
      expect(logger.log('test')).toBe('[LOG] test');
    });

    it('should resolve nested dependencies (A → B → C)', () => {
      container.register({ provide: Logger, useClass: Logger });
      container.register({ provide: Database, useClass: Database });
      container.register({ provide: UserService, useClass: UserService });

      const service = container.resolve<UserService>(UserService);
      const result = service.getUsers();
      expect(result).toBe('[LOG] DB: SELECT * FROM users');
    });

    it('should throw if dependency is not registered', () => {
      container.register({ provide: Database, useClass: Database });
      // Database depends on Logger, which is not registered
      expect(() => container.resolve(Database)).toThrow(
        'no provider registered',
      );
    });
  });

  // ── ValueProvider ──────────────────────────────────────────

  describe('value provider', () => {
    it('should resolve a plain value', () => {
      const mockConfig: IConfig = { port: 8080 };
      container.register({ provide: 'IConfig', useValue: mockConfig });

      const config = container.resolve<IConfig>('IConfig');
      expect(config).toEqual({ port: 8080 });
    });

    it('should allow mock injection for testing', () => {
      const mockLogger = { log: jest.fn().mockReturnValue('mocked') };
      container.register({ provide: Logger, useValue: mockLogger });

      const resolved = container.resolve<Logger>(Logger);
      expect(resolved.log('test')).toBe('mocked');
      expect(mockLogger.log).toHaveBeenCalledWith('test');
    });
  });

  // ── FactoryProvider ────────────────────────────────────────

  describe('factory provider', () => {
    it('should resolve via factory', () => {
      container.register({ provide: Logger, useClass: Logger });
      container.register({
        provide: 'AppConfig',
        useFactory: (logger: unknown) => {
          const l = logger as Logger;
          return { port: 3000, log: l.log('config loaded') };
        },
        inject: [Logger],
      });

      const config = container.resolve<{ port: number; log: string }>(
        'AppConfig',
      );
      expect(config.port).toBe(3000);
      expect(config.log).toBe('[LOG] config loaded');
    });
  });

  // ── Singleton ──────────────────────────────────────────────

  describe('singleton lifecycle', () => {
    it('should return the same instance on multiple resolves', () => {
      container.register({ provide: Logger, useClass: Logger });

      const a = container.resolve<Logger>(Logger);
      const b = container.resolve<Logger>(Logger);
      expect(a).toBe(b); // same reference
    });
  });

  // ── Circular dependency ────────────────────────────────────

  describe('circular dependency detection', () => {
    it('should throw on circular dependencies', () => {
      // Use string tokens with @Inject to create a real circular dependency
      // CircularA → 'circular-b' → CircularB → 'circular-a' → CircularA
      @Injectable()
      class CircularA {
        constructor(@Inject('circular-b') _b: any) {}
      }
      @Injectable()
      class CircularB {
        constructor(@Inject('circular-a') _a: any) {}
      }

      container.register({ provide: 'circular-a', useClass: CircularA });
      container.register({ provide: 'circular-b', useClass: CircularB });

      expect(() => container.resolve('circular-a')).toThrow(
        'circular dependency',
      );
    });
  });

  // ── @Inject token override ─────────────────────────────────

  describe('@Inject token override', () => {
    it('should use @Inject token instead of param type', () => {
      const config: IConfig = { port: 4000 };
      container.register({ provide: 'IConfig', useValue: config });
      container.register({ provide: AppServer, useClass: AppServer });

      const server = container.resolve<AppServer>(AppServer);
      expect(server.config).toEqual({ port: 4000 });
    });
  });

  // ── @Optional ──────────────────────────────────────────────

  describe('@Optional dependency', () => {
    it('should inject undefined when optional dependency is missing', () => {
      container.register({ provide: Logger, useClass: Logger });
      container.register({
        provide: ServiceWithOptional,
        useClass: ServiceWithOptional,
      });

      const service = container.resolve<ServiceWithOptional>(
        ServiceWithOptional,
      );
      expect(service.getConfig()).toBeUndefined();
    });

    it('should inject value when optional dependency is present', () => {
      container.register({ provide: Logger, useClass: Logger });
      container.register({
        provide: 'IConfig',
        useValue: { port: 5000 },
      });
      container.register({
        provide: ServiceWithOptional,
        useClass: ServiceWithOptional,
      });

      const service = container.resolve<ServiceWithOptional>(
        ServiceWithOptional,
      );
      expect(service.getConfig()).toEqual({ port: 5000 });
    });
  });

  // ── Container utilities ────────────────────────────────────

  describe('utility methods', () => {
    it('has() should check token registration', () => {
      expect(container.has(Logger)).toBe(false);
      container.register({ provide: Logger, useClass: Logger });
      expect(container.has(Logger)).toBe(true);
    });

    it('reset() should clear all registrations', () => {
      container.register({ provide: Logger, useClass: Logger });
      container.resolve<Logger>(Logger);
      container.reset();
      expect(container.has(Logger)).toBe(false);
    });

    it('getRegisteredTokens() should return all tokens', () => {
      container.register({ provide: Logger, useClass: Logger });
      container.register({ provide: 'IConfig', useValue: {} });
      expect(container.getRegisteredTokens()).toEqual(
        expect.arrayContaining([Logger, 'IConfig']),
      );
    });

    it('should throw on duplicate token registration', () => {
      container.register({ provide: Logger, useClass: Logger });
      expect(() =>
        container.register({ provide: Logger, useClass: Logger }),
      ).toThrow('already registered');
    });
  });
});
