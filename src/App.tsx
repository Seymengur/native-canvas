import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Responsive, WidthProvider, type Layout, type Layouts } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { AlertCircle, CheckCircle2, LayoutDashboard, LogOut, Settings, X } from 'lucide-react';
import type { CanvasItem, Widget } from './lib/schema';
import { COLS, SESSION_KEY, fixtureFourWidgets, loadCanvas, newItem, saveCanvas } from './lib/storage';
import { AppError, requestWidget } from './lib/api';
import { setFixedNow } from './lib/clock';
import { Login } from './components/Login';
import { WidgetCard } from './components/WidgetCard';
import { PreviewModal } from './components/PreviewModal';
import { CommandBar } from './components/CommandBar';
import { SettingsModal } from './components/SettingsModal';

const ResponsiveGrid = WidthProvider(Responsive);
const ROW_HEIGHT = 80;

interface Toast {
  id: number;
  type: 'error' | 'success';
  message: string;
}
interface Preview {
  kind: 'create' | 'edit';
  widget: Widget;
  targetId?: string;
}

// Yalnızca test amaçlı sabit fixture: ?test_fixture=four_widgets&fixed_now=...
const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const FIXTURE = params.get('test_fixture') === 'four_widgets';
if (FIXTURE) setFixedNow(params.get('fixed_now'));

function readSession(): string | null {
  if (FIXTURE) return 'fixture';
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState<string | null>(readSession);
  const login = (u: string) => {
    try {
      localStorage.setItem(SESSION_KEY, u);
    } catch {
      /* yoksay */
    }
    setUser(u);
  };
  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* yoksay */
    }
    setUser(null);
  };
  if (!user) return <Login onLogin={login} />;
  // key: kullanıcı değişince tuval state'i sıfırdan yüklenir
  return <Canvas key={user} user={user} onLogout={logout} />;
}

function Canvas({ user, onLogout }: { user: string; onLogout: () => void }) {
  const [items, setItems] = useState<CanvasItem[]>(() => (FIXTURE ? fixtureFourWidgets() : loadCanvas(user)));
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const toastId = useRef(0);

  // Kalıcılık: her değişiklikte anında yaz (fixture modunda yazma).
  useEffect(() => {
    if (!FIXTURE) saveCanvas(user, items);
  }, [user, items]);

  const toast = useCallback((type: Toast['type'], message: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 7000);
  }, []);
  const fail = useCallback(
    (e: unknown) => toast('error', e instanceof AppError ? e.message : 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'),
    [toast],
  );

  const create = async (prompt: string) => {
    setBusy(true);
    try {
      const widget = await requestWidget({ mode: 'create', prompt });
      setPreview({ kind: 'create', widget });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const edit = async (item: CanvasItem, prompt: string) => {
    try {
      const widget = await requestWidget({ mode: 'edit', prompt, currentWidget: item.widget });
      setPreview({ kind: 'edit', widget: { ...widget, id: item.widget.id }, targetId: item.widget.id });
    } catch (e) {
      fail(e);
      throw e;
    }
  };

  const confirm = (widget: Widget) => {
    if (!preview) return;
    if (preview.kind === 'create') {
      const w = { ...widget, id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` };
      setItems((prev) => [...prev, newItem(w, prev)]);
    } else {
      // konum ve kullanıcının ayarladığı boyut korunur
      setItems((prev) => prev.map((i) => (i.widget.id === preview.targetId ? { ...i, widget: { ...widget, id: i.widget.id } } : i)));
    }
    setPreview(null);
  };

  const updateWidget = (id: string, widget: Widget) =>
    setItems((prev) => prev.map((i) => (i.widget.id === id ? { ...i, widget } : i)));
  const remove = (id: string) => setItems((prev) => prev.filter((i) => i.widget.id !== id));

  const layout: Layout[] = useMemo(
    () => items.map((i) => ({ i: i.widget.id, x: i.x, y: i.y, w: i.w, h: i.h, minW: 2, minH: 2 })),
    [items],
  );

  const onLayoutChange = (_cur: Layout[], all: Layouts) => {
    const lg = all.lg;
    if (!lg) return;
    setItems((prev) => {
      let changed = false;
      const next = prev.map((it) => {
        const l = lg.find((x) => x.i === it.widget.id);
        if (!l || (l.x === it.x && l.y === it.y && l.w === it.w && l.h === it.h)) return it;
        changed = true;
        return { ...it, x: l.x, y: l.y, w: l.w, h: l.h };
      });
      return changed ? next : prev;
    });
  };

  return (
    <div className="dot-grid min-h-screen pb-32">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white">
            <LayoutDashboard size={15} />
          </span>
          AI-Native Tuval
        </div>
        <div className="flex items-center gap-1.5">
          <span className="mr-1 text-sm text-slate-600" data-testid="active-user">
            {user}
          </span>
          <button aria-label="Ayarlar" title="Ayarlar" onClick={() => setShowSettings(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <Settings size={17} />
          </button>
          <button onClick={onLogout} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">
            <LogOut size={14} /> Çıkış Yap
          </button>
        </div>
      </header>

      {/* Hata/bilgi bildirimleri */}
      <div className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            data-testid={`toast-${t.type}`}
            className={`pointer-events-auto flex max-w-xl items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-lg ${
              t.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {t.type === 'error' ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
            <span className="flex-1">{t.message}</span>
            <button aria-label="Kapat" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
              <X size={15} />
            </button>
          </div>
        ))}
      </div>

      <main className="mx-auto max-w-[1400px] p-4" data-testid="canvas">
        {items.length === 0 && (
          <p className="pointer-events-none pt-24 text-center text-sm text-slate-400" data-testid="empty-hint">
            Tuvalin boş. Aşağıdaki çubuğa niyetini yaz.
          </p>
        )}
        <ResponsiveGrid
          className="layout"
          layouts={{ lg: layout }}
          breakpoints={{ lg: 900, md: 700, sm: 500, xs: 320, xxs: 0 }}
          cols={{ lg: COLS, md: COLS, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={ROW_HEIGHT}
          margin={[16, 16]}
          draggableHandle=".drag-handle"
          onLayoutChange={onLayoutChange}
          resizeHandles={['se']}
        >
          {items.map((it) => (
            <div key={it.widget.id}>
              <WidgetCard
                widget={it.widget}
                onChange={(w) => updateWidget(it.widget.id, w)}
                onDelete={() => remove(it.widget.id)}
                onEdit={(p) => edit(it, p)}
              />
            </div>
          ))}
        </ResponsiveGrid>
      </main>

      <CommandBar busy={busy} onSubmit={create} />

      {preview && (
        <PreviewModal
          key={`${preview.kind}-${preview.widget.id}`}
          widget={preview.widget}
          kind={preview.kind}
          onConfirm={confirm}
          onCancel={() => setPreview(null)}
        />
      )}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} onSaved={(m) => toast('success', m)} />}
    </div>
  );
}
