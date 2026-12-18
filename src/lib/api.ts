import { WidgetSchema, type Widget } from './schema';
import { referenceIso } from './clock';

export class AppError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export const API_KEY_STORAGE = 'ai_canvas_gemini_key';
export const REQUEST_TIMEOUT_MS = 15_000;

export function getStoredKey(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

interface Params {
  mode: 'create' | 'edit';
  prompt: string;
  currentWidget?: Widget;
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'İsteğiniz anlaşılamadı. Lütfen farklı ifade edin.',
  401: 'Gemini API anahtarı eksik veya geçersiz. Ayarlar simgesinden kontrol edin.',
  422: 'İsteğiniz bir kutuya dönüştürülemedi. Lütfen daha açık yazın.',
  429: 'Kota sınırına ulaşıldı. Biraz bekleyip tekrar deneyin.',
  504: 'Yapay zekâ servisine ulaşılamadı.',
};

/** /api/widget çağrısı: 15 sn AbortController zaman aşımı + Zod doğrulaması. */
export async function requestWidget({ mode, prompt, currentWidget }: Params): Promise<Widget> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const key = getStoredKey();
  if (key) headers['x-gemini-api-key'] = key;

  try {
    const res = await fetch('/api/widget', {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ mode, prompt, currentWidget, referenceTime: referenceIso() }),
    });
    let data: { widget?: unknown; error?: { code?: string; message?: string } } = {};
    try {
      data = await res.json();
    } catch {
      /* gövde JSON değil */
    }
    if (!res.ok) {
      throw new AppError(
        data.error?.code ?? `HTTP_${res.status}`,
        data.error?.message ?? STATUS_MESSAGES[res.status] ?? 'Sunucu hatası oluştu. Lütfen tekrar deneyin.',
      );
    }
    const parsed = WidgetSchema.safeParse(data.widget);
    if (!parsed.success) {
      throw new AppError('INVALID_OUTPUT', 'Gelen kutu tanımı geçersiz olduğu için reddedildi. Lütfen tekrar deneyin.');
    }
    return parsed.data;
  } catch (e) {
    if (e instanceof AppError) throw e;
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new AppError('TIMEOUT', 'İstek 15 saniye içinde yanıtlanmadı (zaman aşımı). Lütfen tekrar deneyin.');
    }
    throw new AppError('NETWORK', 'Ağ hatası: sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.');
  } finally {
    clearTimeout(timer);
  }
}
