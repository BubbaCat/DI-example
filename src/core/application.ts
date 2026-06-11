import 'reflect-metadata';

import { Container } from './di/container';
import type { Provider, Token } from './di/types';
import { METADATA_KEYS } from './di/types';
import { Router } from './http/router';
import { HttpServer } from './http/server';
import type { HttpRequest, HttpResponse } from './http/context';
import type { RouteMetadata } from './controller/method-decorators';
import type { ParamMetadata } from './controller/param-decorators';

// ─────────────────────────────────────────────────────────────
// Application — корневой класс фреймворка.
//
// Отвечает за:
//   1. Создание IoC-контейнера и роутера
//   2. Обход дерева модулей и регистрацию провайдеров
//   3. Создание экземпляров контроллеров через DI
//   4. Связывание декорированных методов с маршрутизатором
//   5. Запуск HTTP-сервера
//
// Это аналог NestFactory.create() в Nest.js.
// ─────────────────────────────────────────────────────────────
export class Application {
  private readonly container = new Container();
  private readonly router = new Router();
  private server: HttpServer | null = null;

  private constructor() {}

  /**
   * Фабричный метод: создаёт приложение из корневого модуля.
   * Рекурсивно обходит дерево модулей, регистрирует провайдеры
   * и связывает маршруты контроллеров.
   */
  static async create(moduleClass: Function): Promise<Application> {
    const app = new Application();
    app.registerModule(moduleClass);
    return app;
  }

  /** Запустить HTTP-сервер. */
  async listen(port: number): Promise<void> {
    this.server = new HttpServer(this.router);
    await this.server.listen(port);
  }

  /** Остановить HTTP-сервер. */
  async close(): Promise<void> {
    if (this.server) {
      await this.server.close();
    }
  }

  // ─── Регистрация модуля ─────────────────────────────────────

  private registerModule(moduleClass: Function): void {
    const imports: Function[] =
      Reflect.getMetadata('module:imports', moduleClass) ?? [];
    const controllers: Function[] =
      Reflect.getMetadata('module:controllers', moduleClass) ?? [];
    const providers: (Function | { provide: Token; useClass: Function })[] =
      Reflect.getMetadata('module:providers', moduleClass) ?? [];

    // 1. Рекурсивно обрабатываем импортированные модули
    for (const importedModule of imports) {
      this.registerModule(importedModule);
    }

    // 2. Регистрируем провайдеры в DI-контейнере
    for (const provider of providers) {
      if (typeof provider === 'function') {
        // Класс-провайдер: токен = сам класс
        this.container.register({
          provide: provider,
          useClass: provider,
        });
      } else {
        // Явный провайдер: { provide: Token, useClass: Function }
        this.container.register(provider as Provider);
      }
    }

    // 3. Регистрируем контроллеры как провайдеры в DI-контейнере
    for (const controllerClass of controllers) {
      if (!this.container.has(controllerClass)) {
        this.container.register({
          provide: controllerClass,
          useClass: controllerClass,
        });
      }
    }

    // 4. Создаём контроллеры через DI и биндим их маршруты
    for (const controllerClass of controllers) {
      this.registerController(controllerClass);
    }
  }

  // ─── Регистрация контроллера ────────────────────────────────

  private registerController(controllerClass: Function): void {
    const pathPrefix: string =
      Reflect.getMetadata('controller:path', controllerClass) ?? '/';

    // Создаём экземпляр контроллера через DI-контейнер
    const instance = this.container.resolve(controllerClass);

    // Читаем метаданные маршрутов
    const routes: RouteMetadata[] =
      Reflect.getMetadata('controller:routes', controllerClass) ?? [];

    // Читаем метаданные параметров
    const paramsMap: Map<string | symbol, ParamMetadata[]> =
      Reflect.getMetadata('controller:params', controllerClass) ??
      new Map();

    // Регистрируем каждый маршрут
    for (const route of routes) {
      const fullPath = this.normalizePath(pathPrefix + route.path);
      const handler = (instance as any)[route.handlerName].bind(instance);
      const paramMetas = paramsMap.get(route.handlerName) ?? [];

      this.router.addRoute(route.method, fullPath, (req, res) => {
        return this.handleRequest(req, res, handler, paramMetas);
      });
    }
  }

  // ─── Обработка запроса ──────────────────────────────────────

  private async handleRequest(
    req: HttpRequest,
    res: HttpResponse,
    handler: (...args: unknown[]) => Promise<unknown> | unknown,
    paramMetas: ParamMetadata[],
  ): Promise<void> {
    try {
      // Если тело ещё не прочитано (не POST/PUT/PATCH), пробуем прочитать
      if (req.body === null) {
        const body = await req.readBody().catch(() => null);
        req.body = body;
      }

      const args = this.extractArguments(req, paramMetas);
      const result = await handler(...args);

      res.status(200).json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Internal Server Error';
      const status = (error as any)?.status ?? 500;
      res.status(status).json({ error: message });
    }
  }

  /** Извлечь аргументы для обработчика на основе @Body/@Param/@Query. */
  private extractArguments(
    req: HttpRequest,
    paramMetas: ParamMetadata[],
  ): unknown[] {
    // Сортируем по индексу, чтобы правильно расставить аргументы
    const sorted = [...paramMetas].sort((a, b) => a.index - b.index);

    const args: unknown[] = [];
    for (const meta of sorted) {
      switch (meta.source) {
        case 'body':
          args.push(req.body);
          break;
        case 'param':
          args.push(meta.name ? req.params[meta.name] : req.params);
          break;
        case 'query':
          args.push(meta.name ? req.query[meta.name] : req.query);
          break;
        case 'headers':
          args.push(req.headers);
          break;
      }
    }

    return args;
  }

  /** Нормализовать путь: убрать дублирующиеся слеши. */
  private normalizePath(path: string): string {
    return path.replace(/\/+/g, '/').replace(/\/$/, '') || '/';
  }

  // ─── Утилиты для тестирования ───────────────────────────────

  /** Доступ к контейнеру (для тестов). */
  getContainer(): Container {
    return this.container;
  }

  /** Доступ к роутеру (для тестов). */
  getRouter(): Router {
    return this.router;
  }
}
