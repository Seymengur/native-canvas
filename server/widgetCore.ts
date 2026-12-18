import { WidgetRequestSchema, WidgetSchema, isSafeUrl, type Widget, type WidgetRequest } from '../src/lib/schema.js';

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const geminiUrl = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

/**
 * "Decision, Not Generate": LLM yalnızca aşağıdaki katalogdan bir widget TANIMI (JSON) seçer.
 * Ham HTML/CSS/JS üretmesi yasaktır. Sabit sistem promptu → determinizm.
 */
export const SYSTEM_PROMPT = `You are the widget-decision engine of "AI-Native Canvas".
You NEVER write HTML, CSS or JavaScript. You ONLY answer with ONE strict JSON object describing a widget from the catalog below.
Output JSON only: no markdown, no code fences, no commentary.

Common fields (all widgets): "id" (string), "type", "title" (short, user's language), "accentColor" (one of: slate, blue, emerald, amber, rose, violet), "w" (integer 2-6), "h" (integer 2-5).

Catalog:
1. countdown: targetIso (ISO 8601 date-time), createdIso (optional ISO, set it to referenceTime), showProgress (boolean), subtitle (optional string). Suggested w=4,h=3.
2. todo: items = array of { id (string), text (string), done (boolean) }. Suggested w=3,h=4.
3. note: content (string), tags (optional string array). Suggested w=3,h=3.
4. clock: city (string), timezone (valid IANA name, e.g. Europe/Istanbul, Asia/Tokyo), format24h (boolean, default true). Suggested w=3,h=2.
5. weather: city (string, plain city name). Suggested w=3,h=3.
6. link: links = array of { label, url } where url MUST start with https:// (well-known official sites only, e.g. https://github.com, https://vercel.com). Suggested w=3,h=3.
7. metric: value (number), target (number), unit (string, e.g. "bardak", "sayfa", "%"), step (number, default 1). Suggested w=3,h=3.

Rules:
- Request JSON has: mode ("create" | "edit"), prompt, referenceTime (ISO "now"), and currentWidget (edit only).
- Resolve ALL relative or year-less dates against referenceTime. A year-less date that already passed this year refers to its next occurrence. Default time of day is 09:00 in Europe/Istanbul (+03:00) unless the user states otherwise.
- Prompts may be Turkish or English. Titles and texts should be in the language of the prompt.
- "3/8" style progress means metric with value 3, target 8.
- mode "create": choose the single best-fitting widget type for the intent.
- mode "edit": return the COMPLETE updated version of currentWidget, same "id" and same "type", applying only the requested change (e.g. add a progress bar = showProgress true; "dark blue" = accentColor blue; add a todo item = append a new item with a new id).
- If the request cannot be mapped to any widget (gibberish, harmful, unrelated), answer exactly: {"type":"unsupported","reason":"<short Turkish explanation>"}.`;

export interface CoreRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
}
export interface CoreResponse {
  status: number;
  body: unknown;
}

export type ParseResult =
  | { ok: true; widget: Widget }
  | { ok: false; code: 'UNSUPPORTED' | 'INVALID_OUTPUT'; message: string; details?: unknown };

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

const DEFAULTS: Record<string, { w: number; h: number; accent: string; title: string }> = {
  countdown: { w: 4, h: 3, accent: 'rose', title: 'Geri Sayım' },
  todo: { w: 3, h: 4, accent: 'blue', title: 'Yapılacaklar' },
  note: { w: 3, h: 3, accent: 'amber', title: 'Not' },
  clock: { w: 3, h: 2, accent: 'violet', title: 'Saat' },
  weather: { w: 3, h: 3, accent: 'blue', title: 'Hava Durumu' },
  link: { w: 3, h: 3, accent: 'slate', title: 'Bağlantılar' },
  metric: { w: 3, h: 3, accent: 'emerald', title: 'Hedef' },
};
const ACCENT_LIST: readonly string[] = ['slate', 'blue', 'emerald', 'amber', 'rose', 'violet'];

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'string' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}
function num(v: unknown, fallback: number): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
}

/** Yardımcı/kozmetik alanları güvenli varsayılanlarla tamamlar. Anlam taşıyan alanlara dokunmaz. */
export function normalizeWidget(
  obj: Record<string, unknown>,
  ctx: { mode: 'create' | 'edit'; currentWidget?: Widget; referenceTime?: string },
): Record<string, unknown> {
  const o = { ...obj };
  const d = DEFAULTS[String(o.type)];
  if (ctx.mode === 'edit' && ctx.currentWidget) o.id = ctx.currentWidget.id;
  else if (typeof o.id !== 'string' && typeof o.id !== 'number') o.id = randomId();
  else o.id = String(o.id) || randomId();
  if (!d) return o;
  o.w = clampInt(o.w, 2, 6, d.w);
  o.h = clampInt(o.h, 2, 5, d.h);
  if (typeof o.accentColor !== 'string' || !ACCENT_LIST.includes(o.accentColor.toLowerCase())) o.accentColor = d.accent;
  else o.accentColor = o.accentColor.toLowerCase();
  if (typeof o.title !== 'string' || !o.title.trim()) o.title = d.title;
  else o.title = o.title.slice(0, 80);

  switch (o.type) {
    case 'countdown':
      if (typeof o.showProgress !== 'boolean') o.showProgress = o.showProgress === 'true';
      if (typeof o.createdIso !== 'string' || Number.isNaN(Date.parse(o.createdIso))) {
        if (ctx.referenceTime) o.createdIso = ctx.referenceTime;
        else delete o.createdIso;
      }
      if (o.subtitle === null || typeof o.subtitle !== 'string') delete o.subtitle;
      break;
    case 'todo':
      if (Array.isArray(o.items)) {
        o.items = o.items
          .map((it: unknown, i: number) => {
            if (typeof it === 'string') return { id: `t${i + 1}`, text: it, done: false };
            const r = (it ?? {}) as Record<string, unknown>;
            return { id: r.id != null && String(r.id) ? String(r.id) : `t${i + 1}`, text: String(r.text ?? r.title ?? ''), done: r.done === true };
          })
          .filter((it: { text: string }) => it.text.trim());
      }
      break;
    case 'note':
      if (typeof o.content !== 'string') o.content = '';
      if (!Array.isArray(o.tags)) delete o.tags;
      break;
    case 'clock':
      if (typeof o.format24h !== 'boolean') o.format24h = o.format24h !== 'false';
      break;
    case 'link':
      if (Array.isArray(o.links)) {
        // Güvensiz (javascript: vb.) bağlantılar sessizce atılır; hiç güvenli kalmazsa şema reddeder.
        o.links = o.links.filter((l: unknown) => {
          const r = (l ?? {}) as Record<string, unknown>;
          return typeof r.label === 'string' && typeof r.url === 'string' && isSafeUrl(r.url);
        });
      }
      break;
    case 'metric':
      o.value = typeof o.value === 'string' ? num(o.value, NaN) : o.value;
      o.target = typeof o.target === 'string' ? num(o.target, NaN) : o.target;
      if (o.step === undefined || o.step === null) o.step = 1;
      else if (typeof o.step === 'string') o.step = num(o.step, 1);
      if (typeof o.step === 'number' && !(o.step > 0)) o.step = 1;
      if (typeof o.unit !== 'string') o.unit = '';
      break;
  }
  return o;
}

/** Model çıktısını (metin) güvenle ayrıştırır, normalize eder ve Zod ile doğrular. */
export function parseModelOutput(
  text: string,
  ctx: { mode: 'create' | 'edit'; currentWidget?: Widget; referenceTime?: string },
): ParseResult {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  let data: unknown;
  try {
    data = JSON.parse(cleaned);
  } catch {
    return { ok: false, code: 'INVALID_OUTPUT', message: 'Yapay zekâ geçerli bir JSON döndürmedi. Lütfen isteği yeniden ifade edin.', details: { reason: 'JSON.parse', raw: text.slice(0, 600) } };
  }
  if (Array.isArray(data) && data.length > 0) data = data[0];
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, code: 'INVALID_OUTPUT', message: 'Yapay zekâ beklenen biçimde yanıt vermedi.', details: { reason: 'not-object', raw: text.slice(0, 600) } };
  }
  const rawObj = data as Record<string, unknown>;
  if (rawObj.type === 'unsupported') {
    const reason = typeof rawObj.reason === 'string' ? rawObj.reason : 'Bu isteği bir kutuya dönüştüremedim.';
    return { ok: false, code: 'UNSUPPORTED', message: `İsteğiniz anlaşılamadı: ${reason}` };
  }
  const obj = normalizeWidget(rawObj, ctx);
  const parsed = WidgetSchema.safeParse(obj);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'INVALID_OUTPUT',
      message: 'Yapay zekâdan gelen kutu tanımı şemaya uymuyor, güvenlik nedeniyle reddedildi. Lütfen tekrar deneyin.',
      details: { reason: 'zod', issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`), normalized: obj, raw: text.slice(0, 600) },
    };
  }
  return { ok: true, widget: parsed.data };
}

function err(status: number, code: string, message: string, details?: unknown): CoreResponse {
  return { status, body: { error: { code, message, ...(details !== undefined ? { details } : {}) } } };
}

function headerValue(h: string | string[] | undefined): string | undefined {
  return Array.isArray(h) ? h[0] : h;
}

/** Hem Vercel fonksiyonu hem Vite dev middleware'i bu çekirdeği kullanır. */
export async function handleWidget(
  req: CoreRequest,
  env: { GEMINI_API_KEY?: string; GEMINI_MODEL?: string },
  fetchImpl: typeof fetch = fetch,
  opts: { retryDelaysMs?: number[]; totalBudgetMs?: number } = {},
): Promise<CoreResponse> {
  if (req.method !== 'POST') return err(405, 'METHOD', 'Yalnızca POST desteklenir.');

  const parsedReq = WidgetRequestSchema.safeParse(req.body);
  if (!parsedReq.success) return err(400, 'BAD_REQUEST', 'Geçersiz istek. Lütfen isteğinizi kontrol edin.');
  const request: WidgetRequest = parsedReq.data;
  if (request.mode === 'edit' && !request.currentWidget) {
    return err(400, 'BAD_REQUEST', 'Düzenleme için mevcut kutu bilgisi gerekli.');
  }

  // API anahtarı: önce sunucu ortamı, yoksa kullanıcının ilettiği header.
  const apiKey = env.GEMINI_API_KEY || headerValue(req.headers['x-gemini-api-key'])?.trim();
  if (!apiKey) {
    return err(401, 'NO_KEY', 'Gemini API anahtarı bulunamadı. Sağ üstteki Ayarlar simgesinden anahtarınızı girin.');
  }

  const referenceTime = request.referenceTime ?? new Date().toISOString();
  const userPayload = {
    mode: request.mode,
    referenceTime,
    prompt: request.prompt,
    ...(request.mode === 'edit' ? { currentWidget: request.currentWidget } : {}),
  };

  // Geçici hatalarda (503/429) en fazla 2 tekrar: 1.5 sn ve 3 sn bekleme. Toplam bütçe frontend'in 15 sn'lik
  // zaman aşımının altında kalır (14 sn); deneme başı zaman aşımı kalan süreye göre ayarlanır.
  const delays = opts.retryDelaysMs ?? [1500, 3000];
  const deadline = Date.now() + (opts.totalBudgetMs ?? 14_000);
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(userPayload) }] }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
    },
  });
  let res!: Response;
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(1000, Math.min(20000, deadline - Date.now())));
    try {
      res = await fetchImpl(geminiUrl(env.GEMINI_MODEL || DEFAULT_MODEL), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        signal: controller.signal,
        body,
      });
    } catch {
      return err(504, 'UPSTREAM_NETWORK', 'Yapay zekâ servisine ulaşılamadı veya yanıt zaman aşımına uğradı.');
    } finally {
      clearTimeout(timer);
    }
    const transient = res.status === 503 || res.status === 429;
    const wait = delays[attempt];
    if (!transient || wait === undefined || Date.now() + wait + 1000 > deadline) break;
    await res.text().catch(() => '');
    await new Promise((r) => setTimeout(r, wait));
  }

  if (!res.ok) {
    const raw = await res.text().catch(() => '');
    if (res.status === 503) return err(503, 'OVERLOADED', 'Yapay zekâ servisi şu an yoğun, birkaç saniye sonra tekrar deneyin.');
    if (res.status === 429) return err(429, 'QUOTA', 'Gemini kota sınırına ulaşıldı. Biraz bekleyip tekrar deneyin.');
    if (res.status === 401 || res.status === 403 || raw.includes('API_KEY_INVALID') || raw.includes('API key not valid')) {
      return err(401, 'INVALID_KEY', 'Gemini API anahtarı geçersiz. Ayarlar simgesinden anahtarınızı kontrol edin.');
    }
    return err(502, 'UPSTREAM', 'Yapay zekâ servisi bir hata döndürdü. Lütfen tekrar deneyin.', {
      upstreamStatus: res.status,
      upstreamBody: raw.slice(0, 800),
    });
  }

  let text = '';
  try {
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
  } catch {
    return err(502, 'UPSTREAM', 'Yapay zekâ yanıtı okunamadı.', { reason: 'response-json' });
  }
  if (!text) return err(502, 'INVALID_OUTPUT', 'Yapay zekâ boş yanıt döndürdü.', { reason: 'empty-text (finishReason/safety olabilir)' });

  const result = parseModelOutput(text, { mode: request.mode, currentWidget: request.currentWidget, referenceTime });
  if (!result.ok) return err(result.code === 'UNSUPPORTED' ? 422 : 502, result.code, result.message, result.details);
  return { status: 200, body: { widget: result.widget } };
}


