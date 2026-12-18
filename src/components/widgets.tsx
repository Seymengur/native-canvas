import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2, ExternalLink, Cloud, Wind, Droplets, AlertTriangle } from 'lucide-react';
import {
  isSafeUrl,
  type ClockWidget,
  type CountdownWidget,
  type LinkWidget,
  type MetricWidget,
  type NoteWidget,
  type TodoWidget,
  type WeatherWidget,
  type Widget,
} from '../lib/schema';
import { ACCENT_CLASSES } from '../lib/accent';
import { isFrozen, now, useNow } from '../lib/clock';

interface Props<T> {
  widget: T;
  onChange: (w: Widget) => void;
}

/* ---------- Countdown ---------- */
function CountdownBody({ widget }: Props<CountdownWidget>) {
  const a = ACCENT_CLASSES[widget.accentColor];
  const t = useNow(1000);
  const target = Date.parse(widget.targetIso);
  const diff = target - t;
  const done = diff <= 0;
  const total = Math.max(0, Math.floor(Math.abs(diff) / 1000));
  const parts = [
    { v: Math.floor(total / 86400), l: 'Gün' },
    { v: Math.floor((total % 86400) / 3600), l: 'Saat' },
    { v: Math.floor((total % 3600) / 60), l: 'Dk' },
    { v: total % 60, l: 'Sn' },
  ];
  const created = widget.createdIso ? Date.parse(widget.createdIso) : target - 30 * 86400_000;
  const pct = done ? 100 : Math.min(100, Math.max(0, ((t - created) / Math.max(1, target - created)) * 100));
  return (
    <div className="flex h-full flex-col justify-between gap-2" style={{ containerType: 'inline-size' }}>
      <div className="min-h-0">
        {widget.subtitle && <p className="truncate text-xs text-slate-500">{widget.subtitle}</p>}
        <p className="truncate text-xs text-slate-400">
          {new Date(target).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Istanbul' })}
        </p>
      </div>
      {done ? (
        <p className={`text-center text-[clamp(1.25rem,9cqw,2.5rem)] font-bold ${a.text}`}>Süre doldu 🎉</p>
      ) : (
        <div className="grid grid-cols-4 gap-1.5">
          {parts.map((p) => (
            <div key={p.l} className={`rounded-lg ${a.soft} py-1.5 text-center`}>
              <div className={`font-mono text-[clamp(1rem,9cqw,2.25rem)] font-bold leading-none tabular-nums ${a.text}`}>
                {String(p.v).padStart(2, '0')}
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-wide text-slate-500">{p.l}</div>
            </div>
          ))}
        </div>
      )}
      {widget.showProgress && (
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full ${a.bar} transition-all`} style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-right text-[11px] text-slate-500">%{Math.round(pct)} geçti</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Todo ---------- */
function TodoBody({ widget, onChange }: Props<TodoWidget>) {
  const a = ACCENT_CLASSES[widget.accentColor];
  const [text, setText] = useState('');
  const set = (items: TodoWidget['items']) => onChange({ ...widget, items });
  const add = () => {
    const v = text.trim();
    if (!v) return;
    set([...widget.items, { id: Math.random().toString(36).slice(2, 10), text: v.slice(0, 200), done: false }]);
    setText('');
  };
  const done = widget.items.filter((i) => i.done).length;
  return (
    <div className="flex h-full flex-col gap-2">
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
        {widget.items.length === 0 && <li className="text-sm text-slate-400">Henüz görev yok.</li>}
        {widget.items.map((it) => (
          <li key={it.id} className="group flex items-center gap-2 rounded-md px-1 py-0.5 hover:bg-slate-50">
            <input
              type="checkbox"
              aria-label={it.text}
              checked={it.done}
              onChange={() => set(widget.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
              className="h-4 w-4 shrink-0 cursor-pointer accent-current"
              style={{ accentColor: 'currentColor' }}
            />
            <span className={`min-w-0 flex-1 break-words text-sm ${it.done ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
              {it.text}
            </span>
            <button
              aria-label="Görevi sil"
              onClick={() => set(widget.items.filter((x) => x.id !== it.id))}
              className="shrink-0 text-slate-300 opacity-0 hover:text-rose-500 focus:opacity-100 group-hover:opacity-100"
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-1.5">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Yeni görev…"
          className={`min-w-0 flex-1 rounded-md border border-slate-200 px-2 py-1 text-sm outline-none focus:ring-2 ${a.ring}`}
        />
        <button aria-label="Görev ekle" onClick={add} className={`rounded-md p-1.5 ${a.btn}`}>
          <Plus size={14} />
        </button>
      </div>
      <p className="text-[11px] text-slate-400">
        {done}/{widget.items.length} tamamlandı
      </p>
    </div>
  );
}

/* ---------- Note ---------- */
function NoteBody({ widget, onChange }: Props<NoteWidget>) {
  const a = ACCENT_CLASSES[widget.accentColor];
  return (
    <div className="flex h-full flex-col gap-2">
      <textarea
        value={widget.content}
        maxLength={5000}
        onChange={(e) => onChange({ ...widget, content: e.target.value })}
        placeholder="Notunu yaz…"
        className={`min-h-0 flex-1 resize-none rounded-md border border-transparent bg-transparent p-1 text-sm text-slate-700 outline-none hover:border-slate-200 focus:border-slate-300 focus:ring-2 ${a.ring}`}
      />
      {widget.tags && widget.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {widget.tags.map((t) => (
            <span key={t} className={`rounded-full px-2 py-0.5 text-[11px] ${a.chip}`}>
              #{t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Clock ---------- */
function ClockBody({ widget }: Props<ClockWidget>) {
  const a = ACCENT_CLASSES[widget.accentColor];
  const t = useNow(1000);
  let time = '--:--:--';
  let date = '';
  try {
    time = new Intl.DateTimeFormat('tr-TR', {
      timeZone: widget.timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: !widget.format24h,
    }).format(t);
    date = new Intl.DateTimeFormat('tr-TR', {
      timeZone: widget.timezone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(t);
  } catch {
    date = 'Geçersiz saat dilimi';
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 text-center" style={{ containerType: 'inline-size' }}>
      <div className={`font-mono text-[clamp(1.25rem,14cqw,3.5rem)] font-bold leading-none tabular-nums ${a.text}`}>{time}</div>
      <div className="max-w-full truncate text-sm text-slate-600">{date}</div>
      <div className="max-w-full truncate text-xs text-slate-400">
        {widget.city} · {widget.timezone}
      </div>
    </div>
  );
}

/* ---------- Weather ---------- */
const WMO: Record<number, string> = {
  0: 'Açık', 1: 'Çoğunlukla açık', 2: 'Parçalı bulutlu', 3: 'Kapalı', 45: 'Sisli', 48: 'Kırağılı sis',
  51: 'Hafif çise', 53: 'Çise', 55: 'Yoğun çise', 56: 'Dondurucu çise', 57: 'Yoğun dondurucu çise',
  61: 'Hafif yağmur', 63: 'Yağmur', 65: 'Şiddetli yağmur', 66: 'Dondurucu yağmur', 67: 'Şiddetli dondurucu yağmur',
  71: 'Hafif kar', 73: 'Kar yağışı', 75: 'Yoğun kar', 77: 'Kar taneleri',
  80: 'Hafif sağanak', 81: 'Sağanak', 82: 'Şiddetli sağanak', 85: 'Hafif kar sağanağı', 86: 'Kar sağanağı',
  95: 'Gök gürültülü fırtına', 96: 'Dolu ile fırtına', 99: 'Şiddetli dolu fırtınası',
};

interface WeatherData {
  place: string;
  temp: number;
  code: number;
  wind: number;
  humidity: number;
}

function WeatherBody({ widget }: Props<WeatherWidget>) {
  const a = ACCENT_CLASSES[widget.accentColor];
  const [data, setData] = useState<WeatherData | null>(
    isFrozen() ? { place: widget.city, temp: 18, code: 2, wind: 12, humidity: 60 } : null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isFrozen()) return;
    const ctrl = new AbortController();
    const load = async () => {
      try {
        setError(null);
        const g = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(widget.city)}&count=1&language=tr`,
          { signal: ctrl.signal },
        );
        if (!g.ok) throw new Error('geo');
        const gj = await g.json();
        const r = gj?.results?.[0];
        if (!r) {
          setError(`"${widget.city}" şehri bulunamadı.`);
          return;
        }
        const f = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${r.latitude}&longitude=${r.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`,
          { signal: ctrl.signal },
        );
        if (!f.ok) throw new Error('forecast');
        const fj = await f.json();
        const c = fj?.current;
        if (!c || typeof c.temperature_2m !== 'number') throw new Error('shape');
        setData({
          place: [r.name, r.country].filter(Boolean).join(', '),
          temp: c.temperature_2m,
          code: c.weather_code,
          wind: c.wind_speed_10m,
          humidity: c.relative_humidity_2m,
        });
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        setError('Hava durumu alınamadı (çevrimdışı olabilirsiniz).');
      }
    };
    load();
    const id = setInterval(load, 10 * 60_000);
    return () => {
      ctrl.abort();
      clearInterval(id);
    };
  }, [widget.city]);

  if (error)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-amber-700">
        <AlertTriangle size={22} />
        {error}
      </div>
    );
  if (!data) return <div className="flex h-full items-center justify-center text-sm text-slate-400">Yükleniyor…</div>;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 text-center" style={{ containerType: 'inline-size' }}>
      <div className="max-w-full truncate text-sm text-slate-500">{data.place}</div>
      <div className="flex items-center gap-2">
        <Cloud className={a.text} size={28} />
        <span className={`text-[clamp(1.75rem,16cqw,3.75rem)] font-bold leading-none ${a.text}`}>{Math.round(data.temp)}°C</span>
      </div>
      <div className="text-sm text-slate-700">{WMO[data.code] ?? 'Bilinmiyor'}</div>
      <div className="flex flex-wrap justify-center gap-x-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1"><Wind size={12} /> {Math.round(data.wind)} km/sa</span>
        <span className="inline-flex items-center gap-1"><Droplets size={12} /> %{Math.round(data.humidity)}</span>
      </div>
    </div>
  );
}

/* ---------- Link ---------- */
function LinkBody({ widget }: Props<LinkWidget>) {
  const a = ACCENT_CLASSES[widget.accentColor];
  return (
    <ul className="h-full space-y-1.5 overflow-y-auto pr-1">
      {widget.links.map((l, i) => (
        <li key={`${l.url}-${i}`}>
          {isSafeUrl(l.url) ? (
            <a
              href={l.url.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-2 rounded-lg ${a.soft} px-3 py-2 text-sm font-medium ${a.text} hover:brightness-95`}
            >
              <span className="min-w-0 flex-1 truncate">{l.label}</span>
              <ExternalLink size={14} className="shrink-0" />
            </a>
          ) : (
            <span className="block truncate rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-400" title="Güvensiz bağlantı engellendi">
              {l.label}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Metric ---------- */
function MetricBody({ widget, onChange }: Props<MetricWidget>) {
  const a = ACCENT_CLASSES[widget.accentColor];
  const pct = widget.target > 0 ? Math.min(100, Math.max(0, (widget.value / widget.target) * 100)) : 0;
  const bump = (d: number) => {
    const next = Math.round((widget.value + d * widget.step) * 1000) / 1000;
    onChange({ ...widget, value: Math.max(0, next) });
  };
  return (
    <div className="flex h-full flex-col justify-between gap-2" style={{ containerType: 'inline-size' }}>
      <div className="flex flex-1 items-center justify-center gap-3">
        <button aria-label="Azalt" onClick={() => bump(-1)} className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100">
          <Minus size={16} />
        </button>
        <div className="min-w-0 text-center">
          <div className={`text-[clamp(1.5rem,14cqw,3.5rem)] font-bold leading-none tabular-nums ${a.text}`}>
            {widget.value}
            <span className="text-[0.45em] font-medium text-slate-400"> / {widget.target}</span>
          </div>
          <div className="mt-1 truncate text-xs text-slate-500">{widget.unit}</div>
        </div>
        <button aria-label="Artır" onClick={() => bump(1)} className={`rounded-full p-2 ${a.btn}`}>
          <Plus size={16} />
        </button>
      </div>
      <div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
          <div className={`h-full rounded-full ${a.bar} transition-all`} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-right text-[11px] text-slate-500">%{Math.round(pct)}</p>
      </div>
    </div>
  );
}

export function WidgetBody({ widget, onChange }: { widget: Widget; onChange: (w: Widget) => void }) {
  switch (widget.type) {
    case 'countdown': return <CountdownBody widget={widget} onChange={onChange} />;
    case 'todo': return <TodoBody widget={widget} onChange={onChange} />;
    case 'note': return <NoteBody widget={widget} onChange={onChange} />;
    case 'clock': return <ClockBody widget={widget} onChange={onChange} />;
    case 'weather': return <WeatherBody widget={widget} onChange={onChange} />;
    case 'link': return <LinkBody widget={widget} onChange={onChange} />;
    case 'metric': return <MetricBody widget={widget} onChange={onChange} />;
  }
}

export { now };
