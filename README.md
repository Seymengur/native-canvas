# AI-Native Tuval (AI-Native Canvas)

**YZM301** dersi için geliştirilen, kullanıcının doğal dildeki (Türkçe/İngilizce) niyetinden **dinamik widget'lar (kutular)** üreten bir web uygulaması. Kullanıcı "15 Ocak final sınavıma geri sayım koy" yazar; yapay zekâ uygun kutu **tanımını** (JSON) seçer, kullanıcı önizlemede onaylar ve kutu tuvale sabitlenir.

- 🔗 **Canlı link:** `native-canvas.vercel.app`
- 🎥 **YouTube demo videosu:** `https://youtu.be/7bYuODI-fvc`

## Ekran Görüntüleri

| Boş tuval (ilk giriş) | 4 kutulu dolu tuval |
|---|---|
| ![Boş tuval](docs/screenshots/empty-canvas.png) | ![Dolu tuval](docs/screenshots/filled-canvas.png) |

## Özellikler (Z1–Z9)

| Kod | Özellik |
|---|---|
| Z1 | Kullanıcı adıyla yerel giriş; her kullanıcı için ayrı tuval (`ai_canvas_v1_<username>`) |
| Z2 | İlk girişte tamamen boş, noktalı (dot-grid) tuval + yüzen komut çubuğu |
| Z3 | Niyetten kutu üretimi + Web Speech API (`tr-TR`) sesli giriş |
| Z4 | Onay öncesi canlı önizleme: **"Saklayayım mı?"** → *Evet, Sabitle* / *Hayır, Vazgeç* |
| Z5 | `react-grid-layout` ile sürükle-bırak ve köşeden boyutlandırma (`{x,y,w,h}`) |
| Z6 | "AI ile Düzenle" (önizleme + onay, konum korunur) ve "Sil" |
| Z7 | `localStorage` kalıcılığı (F5 / çıkış-giriş sonrası her şey korunur) |
| Z8 | Gemini API anahtarı yalnızca sunucuda (`api/widget.ts` proxy) |
| Z9 | 15 sn zaman aşımı, Türkçe hata bildirimleri, React `ErrorBoundary` |

**Widget kataloğu (7):** `countdown`, `todo`, `note`, `clock`, `weather` (Open-Meteo, anahtarsız), `link` (yalnızca http/https), `metric`.

## Kullanılan Teknolojiler

React 18 · TypeScript · Vite · Tailwind CSS · Lucide React · react-grid-layout · Zod · Google Gemini API (`gemini-3.5-flash-lite`) · Vercel Serverless Functions · Vitest · Playwright

## Mimari: "Decision, Not Generate"

```
Kullanıcı niyeti ──► /api/widget (proxy) ──► Gemini 3.5 Flash-Lite
                       │  temperature: 0, responseMimeType: application/json
                       │  sabit sistem promptu, referenceTime ile tarih çözümü
                       ▼
                 Zod doğrulaması (backend)  ──►  Zod doğrulaması (frontend)
                                                     ▼
                                        Önizleme ► Onay ► Tuvale sabitle
```

- LLM **asla HTML/CSS/JS üretmez**; yalnızca 7 bileşenlik katalogdan birini seçip katı bir JSON şemasıyla tanımlar.
- Şema [`src/lib/schema.ts`](src/lib/schema.ts) dosyasında tek kaynaktır; hem backend hem frontend aynı Zod şemasını kullanır.
- Bileşenleri React render eder; `link` URL'leri yalnızca `http(s)://` ise tıklanabilir (`javascript:` engellenir, şemada da reddedilir).
- **Determinizm:** `temperature: 0`, sabit model, sabit sistem promptu, `referenceTime` parametresi (testlerde `2026-12-20T12:00:00Z`).
- **Model:** varsayılan `gemini-3.5-flash-lite`; isteğe bağlı olarak `GEMINI_MODEL` ortam değişkeniyle değiştirilebilir.
- **API anahtarı:** önce `process.env.GEMINI_API_KEY`; tanımlı değilse kullanıcının Ayarlar'dan girdiği anahtar (`localStorage` → `x-gemini-api-key` başlığı) kullanılır.
- Yerelde `/api/widget`, `vite.config.mts` içindeki dev middleware ile Vercel'dekiyle **aynı çekirdek kodla** ([`server/widgetCore.ts`](server/widgetCore.ts)) çalışır.

## Kurulum ve Yerel Çalıştırma

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
# .env içine kendi anahtarınızı yazın: GEMINI_API_KEY=...
npm run dev                 # http://localhost:5173
```

Anahtarı <https://aistudio.google.com/apikey> adresinden ücretsiz alabilirsiniz. `.env` yoksa uygulamadaki ⚙️ **Ayarlar** simgesinden anahtarınızı girebilirsiniz.

## Vercel'e Deploy

1. Depoyu GitHub'a gönderin ve Vercel'de **Add New → Project** ile içe aktarın (Framework: Vite, otomatik algılanır).
2. **Settings → Environment Variables** altında `GEMINI_API_KEY` ekleyin (Production/Preview).
3. **Deploy**. `api/widget.ts` otomatik olarak `/api/widget` serverless fonksiyonu olur.

CLI ile: `npx vercel --prod`

## Gemini 3.5 Flash-Lite: Ücretsiz Katman ve Tahmini Maliyet

Ücretsiz katman (Google AI Studio) dakikada ve günde sınırlı istek sunar (ör. ~10 RPM / günlük birkaç yüz istek; güncel limitler için <https://ai.google.dev/gemini-api/docs/rate-limits>). Aşımda 429 döner ve uygulama Türkçe uyarı gösterir.

| Kalem | Tahmini değer (sorgu başına) |
|---|---|
| Girdi (sistem promptu + istek) | ≈ 900–1.100 token |
| Çıktı (widget JSON) | ≈ 100–250 token |
| Düşünme (thinking) | Kullanılmıyor (`thinkingConfig` gönderilmez) |
| Ücretli katman maliyeti (≈ \$0,30 / 1M girdi, ≈ \$2,50 / 1M çıktı) | ≈ \$0,0003 + \$0,0005 ≈ **\$0,0008** (≈ 1.000 sorgu ≈ \$0,8) |
| Ücretsiz katman | \$0 (limit dahilinde) |

> Fiyatlar tahminidir; güncel liste için <https://ai.google.dev/gemini-api/docs/pricing>.

## Testler

```bash
npm test                    # Vitest: şema + golden set (deterministik fixture), hızlı
npm run test:e2e            # Playwright: boş tuval + ekran görüntüsü regresyonu
npm run test:e2e:update     # Ekran görüntüsü baseline'ını yeniden üretir
```

Gerçek Gemini ile golden set değerlendirmesi (başarı oranı raporlanır):

```powershell
$env:LIVE_EVAL=1; npm test          # PowerShell
LIVE_EVAL=1 npm test                # bash
```

- `tests/golden.json`: 10 Türkçe niyet (7 tür + 1 düzenleme + 1 geçersiz niyet + 1 ek geri sayım).
- Test amaçlı sabit tuval: `/?test_fixture=four_widgets&fixed_now=2026-12-20T12:00:00Z` (normal girişte tuval her zaman boştur).
- Ekran görüntüsü baseline'ları işletim sistemine özeldir (`e2e/canvas.spec.ts-snapshots/`); farklı OS'ta `npm run test:e2e:update` çalıştırın.
- README görselleri: `$env:DOCS=1; npx playwright test e2e/docs.spec.ts`

### Test Sonuçları

| Test paketi | Komut | Sonuç | Tarih |
|---|---|---|---|
| Vitest (şema + golden, fixture) | `npm test` | 37 geçti, 1 atlandı (LIVE_EVAL) | 2026-12-18 |
| Golden set — LIVE_EVAL (type doğruluğu / şema geçerliliği) | `LIVE_EVAL=1 npm test` | Golden set — LIVE_EVAL (type doğruluğu / şema geçerliliği) | `LIVE_EVAL=1 npm test` | **10/10 (%100) type doğruluğu, 10/10 (%100) şema geçerliliği** (`gemini-3.5-flash-lite`, `temperature: 0`, 61.59s) | 2026-12-18 | |
| Playwright E2E + görsel regresyon | `npm run test:e2e` | 2 geçti, 1 atlandı (docs) | 2026-12-18 |
| Build | `npm run build` | Başarılı | 2026-12-18 |

## Dosya Yapısı

```
api/widget.ts          Vercel serverless proxy
server/widgetCore.ts   Gemini çağrısı, sistem promptu, doğrulama (dev + prod ortak)
src/lib/schema.ts      Zod widget şemaları
src/components/        Widget'lar, önizleme, komut çubuğu, ayarlar
tests/                 Vitest + golden.json
e2e/                   Playwright
```


