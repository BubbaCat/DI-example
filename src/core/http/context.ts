import type { IncomingMessage, ServerResponse } from 'node:http';

// ─────────────────────────────────────────────────────────────
// HttpRequest — обёртка над Node.js IncomingMessage.
// Предоставляет удобные методы для чтения тела запроса.
// ─────────────────────────────────────────────────────────────
export class HttpRequest {
  public readonly method: string;
  public readonly url: string;
  public readonly headers: Record<string, string | string[] | undefined>;
  public params: Record<string, string> = {};
  public query: Record<string, string> = {};
  public body: unknown = null;

  constructor(private readonly raw: IncomingMessage) {
    this.method = raw.method ?? 'GET';
    this.url = raw.url ?? '/';
    this.headers = raw.headers as Record<string, string | string[] | undefined>;
  }

  /** Прочитать тело запроса как JSON. */
  async readBody(): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      this.raw.on('data', (chunk: Buffer) => chunks.push(chunk));
      this.raw.on('end', () => {
        const rawBody = Buffer.concat(chunks).toString('utf-8');
        if (!rawBody) {
          resolve(null);
          return;
        }
        try {
          resolve(JSON.parse(rawBody));
        } catch {
          reject(new Error('Invalid JSON body'));
        }
      });
      this.raw.on('error', reject);
    });
  }
}

// ─────────────────────────────────────────────────────────────
// HttpResponse — обёртка над Node.js ServerResponse.
// Предоставляет fluent-интерфейс для отправки ответов.
// ─────────────────────────────────────────────────────────────
export class HttpResponse {
  private statusCode = 200;
  private responseHeaders: Record<string, string> = {};

  constructor(private readonly raw: ServerResponse) {}

  /** Установить HTTP-статус. */
  status(code: number): this {
    this.statusCode = code;
    return this;
  }

  /** Установить заголовок. */
  setHeader(name: string, value: string): this {
    this.responseHeaders[name] = value;
    return this;
  }

  /** Отправить JSON-ответ. */
  json(data: unknown): void {
    const body = JSON.stringify(data);
    this.raw.writeHead(this.statusCode, {
      'Content-Type': 'application/json',
      ...this.responseHeaders,
    });
    this.raw.end(body);
  }

  /** Отправить текстовый ответ. */
  send(data: string): void {
    this.raw.writeHead(this.statusCode, {
      'Content-Type': 'text/plain',
      ...this.responseHeaders,
    });
    this.raw.end(data);
  }
}
