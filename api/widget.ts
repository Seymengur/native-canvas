import { handleWidget } from '../server/widgetCore.js';

// Vercel Serverless Function. API anahtarı YALNIZCA process.env.GEMINI_API_KEY'den okunur.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  try {
    const result = await handleWidget(
      { method: req.method, headers: req.headers, body: req.body },
      { GEMINI_API_KEY: process.env.GEMINI_API_KEY, GEMINI_MODEL: process.env.GEMINI_MODEL },
    );
    res.status(result.status).json(result.body);
  } catch {
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Sunucuda beklenmeyen bir hata oluştu.' } });
  }
}

