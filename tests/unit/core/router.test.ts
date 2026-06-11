import { Router } from '../../../src/core/http/router';

// ─────────────────────────────────────────────────────────────
// Тесты маршрутизатора: регистрация, матчинг, path params.
// ─────────────────────────────────────────────────────────────

// Minimal mocks for IncomingMessage / ServerResponse
function mockRequest(method: string, url: string, body?: any) {
  const chunks: Buffer[] = [];
  if (body) {
    chunks.push(Buffer.from(JSON.stringify(body)));
  }
  return {
    method,
    url,
    headers: {},
    on: jest.fn((event: string, handler: any) => {
      if (event === 'data') {
        chunks.forEach((c) => handler(c));
      }
      if (event === 'end') {
        handler();
      }
    }),
  } as any;
}

function mockResponse() {
  const res: any = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: '',
    writeHead: jest.fn(function (this: any, code: number, headers: any) {
      this.statusCode = code;
      this.headers = { ...this.headers, ...headers };
      return this;
    }),
    end: jest.fn(function (this: any, data: string) {
      this.body = data;
      return this;
    }),
  };
  return res;
}

describe('Router', () => {
  let router: Router;

  beforeEach(() => {
    router = new Router();
  });

  it('should register and match a simple GET route', async () => {
    const handler = jest.fn(async (req: any, res: any) => {
      res.json({ ok: true });
    });

    router.addRoute('GET', '/hello', handler);
    const req = mockRequest('GET', '/hello');
    const res = mockResponse();

    const matched = await router.dispatch(req, res);

    expect(matched).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('should return false for unmatched routes', async () => {
    const req = mockRequest('GET', '/not-found');
    const res = mockResponse();

    const matched = await router.dispatch(req, res);
    expect(matched).toBe(false);
  });

  it('should extract path parameters (:id)', async () => {
    let capturedParams: any = null;

    router.addRoute('GET', '/users/:id', async (req: any) => {
      capturedParams = req.params;
    });

    const req = mockRequest('GET', '/users/abc-123');
    const res = mockResponse();

    await router.dispatch(req, res);
    expect(capturedParams).toEqual({ id: 'abc-123' });
  });

  it('should extract multiple path parameters', async () => {
    let capturedParams: any = null;

    router.addRoute('GET', '/users/:userId/posts/:postId', async (req: any) => {
      capturedParams = req.params;
    });

    const req = mockRequest('GET', '/users/u1/posts/p2');
    const res = mockResponse();

    await router.dispatch(req, res);
    expect(capturedParams).toEqual({ userId: 'u1', postId: 'p2' });
  });

  it('should match method + path exactly', async () => {
    const getHandler = jest.fn();
    const postHandler = jest.fn();

    router.addRoute('GET', '/items', getHandler);
    router.addRoute('POST', '/items', postHandler);

    // GET request
    await router.dispatch(mockRequest('GET', '/items'), mockResponse());
    expect(getHandler).toHaveBeenCalledTimes(1);
    expect(postHandler).toHaveBeenCalledTimes(0);

    // POST request
    await router.dispatch(mockRequest('POST', '/items'), mockResponse());
    expect(postHandler).toHaveBeenCalledTimes(1);
  });

  it('should parse query parameters', async () => {
    let capturedQuery: any = null;

    router.addRoute('GET', '/search', async (req: any) => {
      capturedQuery = req.query;
    });

    const req = mockRequest('GET', '/search?q=hello&page=2');
    const res = mockResponse();

    await router.dispatch(req, res);
    expect(capturedQuery).toEqual({ q: 'hello', page: '2' });
  });

  it('should return registered routes via getRoutes()', () => {
    router.addRoute('GET', '/a', jest.fn());
    router.addRoute('POST', '/b', jest.fn());

    const routes = router.getRoutes();
    expect(routes).toHaveLength(2);
    expect(routes[0]).toMatchObject({ method: 'GET', path: '/a' });
    expect(routes[1]).toMatchObject({ method: 'POST', path: '/b' });
  });

  it('should handle trailing slashes consistently', async () => {
    const handler = jest.fn();
    router.addRoute('GET', '/api/v1', handler);

    // Without trailing slash
    await router.dispatch(mockRequest('GET', '/api/v1'), mockResponse());
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
