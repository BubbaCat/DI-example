import { Container } from '../../src/core/di/container';
import type { Provider } from '../../src/core/di/types';

// ─────────────────────────────────────────────────────────────
// Helpers для тестирования с DI-контейнером.
// Демонстрируют, как DI упрощает подстановку моков.
// ─────────────────────────────────────────────────────────────

/** Создать свежий контейнер для каждого теста. */
export function createTestContainer(): Container {
  return new Container();
}

/** Зарегистрировать mock-объект как value provider. */
export function registerMock<T>(
  container: Container,
  token: object | string,
  mock: T,
): void {
  container.register({ provide: token, useValue: mock } as Provider);
}
