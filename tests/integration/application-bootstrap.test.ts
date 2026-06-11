import 'reflect-metadata';

import { Application } from '../../src/core/application';
import { AppModule } from '../../src/app.module';
import type { RouteDefinition } from '../../src/core/http';

// ─────────────────────────────────────────────────────────────
// Интеграционный тест: Application.create(AppModule).
//
// Проверяет, что весь процесс bootstrap проходит без ошибок:
//   - Модуль обрабатывается
//   - Провайдеры регистрируются в DI-контейнере
//   - Контроллеры создаются
//   - Маршруты связываются
// ─────────────────────────────────────────────────────────────

describe('Application bootstrap', () => {
  it('should create application from AppModule without errors', async () => {
    const app = await Application.create(AppModule);
    expect(app).toBeDefined();
    expect(app.getContainer()).toBeDefined();
    expect(app.getRouter()).toBeDefined();
  });

  it('should register routes from controllers', async () => {
    const app = await Application.create(AppModule);
    const routes = app.getRouter().getRoutes();

    expect(routes.length).toBeGreaterThan(0);

    const paths = routes.map((r: RouteDefinition) => `${r.method} ${r.path}`);

    expect(paths).toContain('GET /users');
    expect(paths).toContain('GET /users/:id');
    expect(paths).toContain('POST /users');
    expect(paths).toContain('POST /users/:id/notify');
    expect(paths).toContain('DELETE /users/:id');
    expect(paths).toContain('GET /notifications/channels');
    expect(paths).toContain('GET /notifications/history/:userId');
  });

  it('should have all providers registered in container', async () => {
    const app = await Application.create(AppModule);
    const container = app.getContainer();

    expect(container.has('IUserRepository')).toBe(true);

    const tokens = container.getRegisteredTokens();
    expect(tokens.length).toBeGreaterThan(0);
  });
});
