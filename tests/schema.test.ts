import { describe, expect, it } from 'vitest';
import { WidgetSchema, isSafeUrl } from '../src/lib/schema';
import { parseModelOutput, handleWidget } from '../server/widgetCore';

const common = { id: 'a1', title: 'Test', accentColor: 'blue', w: 3, h: 3 };

const good = [
  { ...common, type: 'countdown', targetIso: '2027-01-15T09:00:00+03:00', showProgress: true },
  { ...common, type: 'todo', items: [{ id: '1', text: 'Kod yaz', done: false }] },
  { ...common, type: 'note', content: 'merhaba', tags: ['a'] },
  { ...common, type: 'clock', city: 'Tokyo', timezone: 'Asia/Tokyo', format24h: true },
  { ...common, type: 'weather', city: 'İstanbul' },
  { ...common, type: 'link', links: [{ label: 'GitHub', url: 'https://github.com' }] },
  { ...common, type: 'metric', value: 3, target: 8, unit: 'bardak' },
];

describe('WidgetSchema - bilinen iyi JSON', () => {
  it.each(good.map((g) => [g.type, g] as const))('%s geçerli', (_t, w) => {
    expect(WidgetSchema.safeParse(w).success).toBe(true);
  });
  it('metric step varsayılanı 1', () => {
    const r = WidgetSchema.parse(good[6]);
    expect(r.type === 'metric' && r.step).toBe(1);
  });
});

describe('WidgetSchema - bilinen kötü JSON', () => {
  it('geçersiz type reddedilir', () => {
    expect(WidgetSchema.safeParse({ ...common, type: 'script', content: '<script>' }).success).toBe(false);
  });
  it('javascript: linki reddedilir (XSS)', () => {
    const bad = { ...common, type: 'link', links: [{ label: 'x', url: 'javascript:alert(1)' }] };
    expect(WidgetSchema.safeParse(bad).success).toBe(false);
  });
  it('data: ve JAVASCRIPT: (büyük harf) reddedilir', () => {
    expect(isSafeUrl('data:text/html,<b>')).toBe(false);
    expect(isSafeUrl(' JavaScript:alert(1)')).toBe(false);
    expect(isSafeUrl('https://example.com')).toBe(true);
  });
  it('eksik alan reddedilir', () => {
    expect(WidgetSchema.safeParse({ ...common, type: 'metric', value: 1, unit: 'x' }).success).toBe(false);
  });
  it('geçersiz timezone reddedilir', () => {
    expect(WidgetSchema.safeParse({ ...common, type: 'clock', city: 'X', timezone: 'Mars/Olympus', format24h: true }).success).toBe(false);
  });
  it('w/h aralık dışı reddedilir', () => {
    expect(WidgetSchema.safeParse({ ...good[2], w: 9 }).success).toBe(false);
    expect(WidgetSchema.safeParse({ ...good[2], h: 1 }).success).toBe(false);
  });
  it('geçersiz accentColor ve tarih reddedilir', () => {
    expect(WidgetSchema.safeParse({ ...good[2], accentColor: 'pink' }).success).toBe(false);
    expect(WidgetSchema.safeParse({ ...good[0], targetIso: 'yarın' }).success).toBe(false);
  });
});

describe('parseModelOutput', () => {
  it('kod çiti içindeki JSON ayrıştırılır ve id atanır', () => {
    const { id: _id, ...noId } = good[3];
    const r = parseModelOutput('```json\n' + JSON.stringify(noId) + '\n```', { mode: 'create' });
    expect(r.ok && r.widget.id.length > 0).toBe(true);
  });
  it('bozuk JSON → INVALID_OUTPUT', () => {
    const r = parseModelOutput('{bozuk', { mode: 'create' });
    expect(!r.ok && r.code).toBe('INVALID_OUTPUT');
  });
  it('eksik/yardımcı alanlar güvenli varsayılanlarla normalize edilir', () => {
    const r = parseModelOutput('{"type":"metric","title":"Su","value":"3","target":8,"unit":"bardak","w":99,"accentColor":"pink"}', { mode: 'create' });
    expect(r.ok && r.widget.type === 'metric' && r.widget.value === 3 && r.widget.step === 1 && r.widget.w === 6 && r.widget.accentColor === 'emerald').toBe(true);
  });
  it('güvensiz linkler normalize sırasında atılır; hiç güvenli kalmazsa reddedilir', () => {
    const r = parseModelOutput('{"type":"link","links":[{"label":"x","url":"javascript:alert(1)"}]}', { mode: 'create' });
    expect(r.ok).toBe(false);
  });
  it('unsupported → UNSUPPORTED', () => {
    const r = parseModelOutput('{"type":"unsupported","reason":"x"}', { mode: 'create' });
    expect(!r.ok && r.code).toBe('UNSUPPORTED');
  });
});

describe('handleWidget (sahte fetch ile)', () => {
  const body = { mode: 'create', prompt: 'Tokyo saati', referenceTime: '2026-12-20T12:00:00Z' };
  const gemini = (text: string, status = 200) =>
    (async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status })) as unknown as typeof fetch;

  it('anahtar yoksa 401 NO_KEY', async () => {
    const r = await handleWidget({ method: 'POST', headers: {}, body }, {});
    expect(r.status).toBe(401);
  });
  it('header anahtarıyla çalışır, temperature 0 gönderir', async () => {
    let sent: { generationConfig?: { temperature?: number; responseMimeType?: string } } = {};
    const f = (async (_u: string, init: RequestInit) => {
      sent = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(good[3]) }] } }] }));
    }) as unknown as typeof fetch;
    const r = await handleWidget({ method: 'POST', headers: { 'x-gemini-api-key': 'k' }, body }, {}, f);
    expect(r.status).toBe(200);
    expect(sent.generationConfig?.temperature).toBe(0);
    expect(sent.generationConfig?.responseMimeType).toBe('application/json');
  });
  it('429 kota hatası eşlenir', async () => {
    const r = await handleWidget({ method: 'POST', headers: {}, body }, { GEMINI_API_KEY: 'k' }, gemini('{}', 429), { retryDelaysMs: [1, 1] });
    expect(r.status).toBe(429);
  });
  it('şemaya uymayan çıktı reddedilir', async () => {
    const r = await handleWidget({ method: 'POST', headers: {}, body }, { GEMINI_API_KEY: 'k' }, gemini('{"type":"countdown"}'));
    expect(r.status).toBe(502);
  });
  it('503/429 için en fazla 2 tekrar dener; sonunda başarırsa 200, hep 503 ise Türkçe mesaj', async () => {
    const fast = { retryDelaysMs: [1, 1] };
    let calls = 0;
    const flaky = (async () => {
      calls++;
      if (calls === 1) return new Response('{"error":{"status":"UNAVAILABLE"}}', { status: 503 });
      if (calls === 2) return new Response('{}', { status: 429 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(good[3]) }] } }] }));
    }) as unknown as typeof fetch;
    const ok = await handleWidget({ method: 'POST', headers: {}, body }, { GEMINI_API_KEY: 'k' }, flaky, fast);
    expect(ok.status).toBe(200);
    expect(calls).toBe(3);

    let n = 0;
    const down = (async () => { n++; return new Response('{}', { status: 503 }); }) as unknown as typeof fetch;
    const r = await handleWidget({ method: 'POST', headers: {}, body }, { GEMINI_API_KEY: 'k' }, down, fast);
    expect(n).toBe(3);
    expect(r.status).toBe(503);
    expect((r.body as { error: { message: string } }).error.message).toBe('Yapay zekâ servisi şu an yoğun, birkaç saniye sonra tekrar deneyin.');

    let k = 0;
    const bad = (async () => { k++; return new Response('{}', { status: 400 }); }) as unknown as typeof fetch;
    await handleWidget({ method: 'POST', headers: {}, body }, { GEMINI_API_KEY: 'k' }, bad, fast);
    expect(k).toBe(1); // kalıcı hatada tekrar yok
  });
  it('ağ hatası çökmez', async () => {
    const f = (async () => { throw new Error('net'); }) as unknown as typeof fetch;
    const r = await handleWidget({ method: 'POST', headers: {}, body }, { GEMINI_API_KEY: 'k' }, f);
    expect(r.status).toBe(504);
  });
});
