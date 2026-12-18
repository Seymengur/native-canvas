import { describe, expect, it } from 'vitest';
import { loadEnv } from 'vite';
import golden from './golden.json';
import { handleWidget, parseModelOutput } from '../server/widgetCore';
import { WidgetSchema, type Widget } from '../src/lib/schema';

interface Case {
  id: string;
  intent: string;
  mode: 'create' | 'edit';
  referenceTime: string;
  currentWidget?: unknown;
  expectedType: string;
  requiredFields: string[];
  expectedValues?: Record<string, unknown>;
  fixtureOutput: unknown;
}
const cases = golden as Case[];

function check(c: Case, result: ReturnType<typeof parseModelOutput>): string[] {
  const problems: string[] = [];
  if (c.expectedType === 'unsupported') {
    if (result.ok || result.code !== 'UNSUPPORTED') problems.push('unsupported bekleniyordu');
    return problems;
  }
  if (!result.ok) return [`şema/ayrıştırma hatası: ${result.message}`];
  const w = result.widget as Record<string, unknown>;
  if (w.type !== c.expectedType) problems.push(`type ${String(w.type)} ≠ ${c.expectedType}`);
  for (const f of c.requiredFields) if (!(f in w) || w[f] === undefined) problems.push(`eksik alan: ${f}`);
  for (const [k, v] of Object.entries(c.expectedValues ?? {})) if (w[k] !== v) problems.push(`${k}=${String(w[k])} ≠ ${String(v)}`);
  return problems;
}

describe('Golden set (deterministik fixture)', () => {
  it('10 senaryo vardır ve 7 türün hepsini kapsar', () => {
    expect(cases).toHaveLength(10);
    const types = new Set(cases.map((c) => c.expectedType));
    for (const t of ['countdown', 'todo', 'note', 'clock', 'weather', 'link', 'metric']) expect(types.has(t)).toBe(true);
    expect(cases.some((c) => c.mode === 'edit')).toBe(true);
    expect(cases.some((c) => c.expectedType === 'unsupported')).toBe(true);
  });

  it.each(cases.map((c) => [c.id, c] as const))('%s', (_id, c) => {
    const current = c.currentWidget ? (WidgetSchema.parse(c.currentWidget) as Widget) : undefined;
    const result = parseModelOutput(JSON.stringify(c.fixtureOutput), { mode: c.mode, currentWidget: current });
    expect(check(c, result)).toEqual([]);
  });
});

// LIVE_EVAL=1 npm test  → gerçek Gemini API ile ölçüm
describe.skipIf(!process.env.LIVE_EVAL)('Golden set (LIVE_EVAL: gerçek Gemini)', () => {
  it(
    'başarı oranını ölçer ve raporlar',
    async () => {
      const env = loadEnv('test', process.cwd(), '');
      const apiKey = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY;
      expect(apiKey, 'GEMINI_API_KEY gerekli').toBeTruthy();
      let typeOk = 0;
      let schemaOk = 0;
      const rows: string[] = [];
      for (const c of cases) {
        const res = await handleWidget(
          { method: 'POST', headers: {}, body: { mode: c.mode, prompt: c.intent, referenceTime: c.referenceTime, currentWidget: c.currentWidget } },
          { GEMINI_API_KEY: apiKey },
        );
        let ok = false;
        if (c.expectedType === 'unsupported') {
          ok = res.status === 422;
          if (!ok) rows.push(`  ✗ ${c.id}: unsupported bekleniyordu, HTTP ${res.status} ${JSON.stringify(res.body)}`);
          typeOk += ok ? 1 : 0;
          schemaOk += 1;
        } else if (res.status === 200) {
          const w = (res.body as { widget: unknown }).widget;
          const parsed = WidgetSchema.safeParse(w);
          if (parsed.success) schemaOk++;
          const problems = parsed.success ? check(c, { ok: true, widget: parsed.data }) : ['şema'];
          ok = problems.length === 0;
          if (parsed.success && parsed.data.type === c.expectedType) typeOk++;
          if (!ok) rows.push(`  ✗ ${c.id}: ${problems.join('; ')}`);
        } else {
          const err = (res.body as { error?: { code?: string; message?: string; details?: unknown } }).error;
          rows.push(`  ✗ ${c.id}: HTTP ${res.status} ${err?.code ?? ''} ${err?.message ?? ''}\n     details: ${JSON.stringify(err?.details)}`);
        }
        await new Promise((r) => setTimeout(r, 500)); // senaryolar arası kısa bekleme (503/429 için çekirdekte retry var)
      }
      const n = cases.length;
      console.log(`\nLIVE_EVAL sonucu: type doğruluğu ${typeOk}/${n} (%${Math.round((typeOk / n) * 100)}), şema geçerliliği ${schemaOk}/${n} (%${Math.round((schemaOk / n) * 100)})\n${rows.join('\n')}`);
      expect(typeOk / n).toBeGreaterThanOrEqual(0.9);
      expect(schemaOk / n).toBeGreaterThanOrEqual(0.9);
    },
    180_000,
  );
});
