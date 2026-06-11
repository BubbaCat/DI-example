import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpRequest, HttpResponse } from './context';

// ─────────────────────────────────────────────────────────────
// Определение маршрута: метод + путь + обработчик.
// ─────────────────────────────────────────────────────────────
export interface RouteDefinition {
  method: string;
  path: string;
  handler: (req: HttpRequest, res: HttpResponse) => Promise<void> | void;
}

// ─────────────────────────────────────────────────────────────
// Router — реестр маршрутов и диспетчер запросов.
//
// Ответственность (SRP): связывает HTTP-запросы с обработчиками.
// Поддерживает path params (/users/:id) и query params.
// ─────────────────────────────────────────────────────────────
export class Router {
  private readonly routes: RouteDefinition[] = [];

  /** Зарегистрировать маршрут. */
  addRoute(
    method: string,
    path: string,
    handler: RouteDefinition['handler'],
  ): void {
    this.routes.push({ method: method.toUpperCase(), path, handler });
  }

  /** Диспетчеризовать входящий запрос. */
  async dispatch(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<boolean> {
    const httpReq = new HttpRequest(req);
    const httpRes = new HttpResponse(res);

    const method = httpReq.method.toUpperCase();
    const url = httpReq.url.split('?')[0] ?? '/';
    const queryString = httpReq.url.split('?')[1] ?? '';

    // Парсим query parameters
    httpReq.query = this.parseQuery(queryString);

    // Ищем подходящий маршрут
    for (const route of this.routes) {
      if (route.method !== method) continue;

      const params = this.matchPath(route.path, url);
      if (params !== null) {
        httpReq.params = params;

        // Читаем тело для методов, которые его имеют
        if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
          httpReq.body = await httpReq.readBody();
        }

        await route.handler(httpReq, httpRes);
        return true;
      }
    }

    return false;
  }

  /** Получить все зарегистрированные маршруты (для отладки). */
  getRoutes(): ReadonlyArray<Readonly<RouteDefinition>> {
    return this.routes;
  }

  // ─── Приватные методы ──────────────────────────────────────

  /**
   * Сопоставить путь маршрута с URL.
   * Поддерживает path params: /users/:id → /users/abc-123
   * Возвращает Record<string, string> с параметрами или null.
   */
  private matchPath(
    routePath: string,
    requestUrl: string,
  ): Record<string, string> | null {
    const routeSegments = this.splitPath(routePath);
    const urlSegments = this.splitPath(requestUrl);

    if (routeSegments.length !== urlSegments.length) {
      return null;
    }

    const params: Record<string, string> = {};

    for (let i = 0; i < routeSegments.length; i++) {
      const routeSeg = routeSegments[i];
      const urlSeg = urlSegments[i];

      if (routeSeg.startsWith(':')) {
        // Path parameter
        params[routeSeg.slice(1)] = urlSeg;
      } else if (routeSeg !== urlSeg) {
        return null;
      }
    }

    return params;
  }

  /** Разбить путь на сегменты, убрав пустые. */
  private splitPath(path: string): string[] {
    return path.split('/').filter((s) => s.length > 0);
  }

  /** Парсинг query string: "a=1&b=2" → { a: '1', b: '2' } */
  private parseQuery(queryString: string): Record<string, string> {
    const result: Record<string, string> = {};
    if (!queryString) return result;

    for (const pair of queryString.split('&')) {
      const [key, value] = pair.split('=');
      if (key) {
        result[decodeURIComponent(key)] = value
          ? decodeURIComponent(value)
          : '';
      }
    }

    return result;
  }
}
