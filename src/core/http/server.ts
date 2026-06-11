import * as http from 'node:http';

import { Router } from './router';

// ─────────────────────────────────────────────────────────────
// HttpServer — обёртка над Node.js http.createServer.
//
// Ответственность (SRP): управление жизненным циклом HTTP-сервера.
// Не знает о маршрутах — делегирует запросы Router'у.
// ─────────────────────────────────────────────────────────────
export class HttpServer {
  private server: http.Server | null = null;

  constructor(private readonly router: Router) {}

  /** Запустить сервер на указанном порту. */
  listen(port: number): Promise<void> {
    return new Promise((resolve) => {
      this.server = http.createServer(async (req, res) => {
        try {
          const handled = await this.router.dispatch(req, res);

          if (!handled) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Not Found' }));
          }
        } catch (error) {
          console.error('[HttpServer] Unhandled error:', error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Internal Server Error' }));
        }
      });

      this.server.listen(port, () => resolve());
    });
  }

  /** Остановить сервер. */
  close(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.server) {
        resolve();
        return;
      }
      this.server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}
