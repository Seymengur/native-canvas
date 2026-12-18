import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { handleWidget } from './server/widgetCore.js';

/**
 * Geliştirme middleware'i: `npm run dev` sırasında /api/widget isteklerini
 * Vercel fonksiyonuyla AYNI çekirdek kodla (server/widgetCore.ts) karşılar.
 * GEMINI_API_KEY .env dosyasından okunur; frontend'e asla sızdırılmaz.
 */
function devApiPlugin(): Plugin {
  return {
    name: 'dev-api-widget',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      server.middlewares.use('/api/widget', (req, res) => {
        const chunks: Buffer[] = [];
        req.on('data', (c) => chunks.push(c as Buffer));
        req.on('end', async () => {
          let body: unknown = undefined;
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            body = raw ? JSON.parse(raw) : undefined;
          } catch {
            body = undefined;
          }
          try {
            const result = await handleWidget(
              { method: req.method, headers: req.headers, body },
              { GEMINI_API_KEY: env.GEMINI_API_KEY, GEMINI_MODEL: env.GEMINI_MODEL },
            );
            res.statusCode = result.status;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(result.body));
          } catch {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: { code: 'INTERNAL', message: 'Sunucuda beklenmeyen bir hata oluştu.' } }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApiPlugin()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});

