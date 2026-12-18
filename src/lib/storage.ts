import { CanvasItemSchema, type CanvasItem, type Widget } from './schema';

export const COLS = 12;
export const storageKey = (user: string) => `ai_canvas_v1_${user}`;
export const SESSION_KEY = 'ai_canvas_session_user';

export function loadCanvas(user: string): CanvasItem[] {
  try {
    const raw = localStorage.getItem(storageKey(user));
    if (!raw) return [];
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: CanvasItem[] = [];
    for (const it of arr) {
      const p = CanvasItemSchema.safeParse(it);
      if (p.success) out.push(p.data);
    }
    return out;
  } catch {
    return [];
  }
}

export function saveCanvas(user: string, items: CanvasItem[]): void {
  try {
    localStorage.setItem(storageKey(user), JSON.stringify(items));
  } catch {
    /* kota dolu / gizli mod: sessizce yoksay */
  }
}

/** Izgarada çakışmayan ilk boş konumu bulur. */
export function findFreeSpot(items: CanvasItem[], w: number, h: number): { x: number; y: number } {
  const overlaps = (x: number, y: number) =>
    items.some((i) => x < i.x + i.w && x + w > i.x && y < i.y + i.h && y + h > i.y);
  for (let y = 0; y < 500; y++) {
    for (let x = 0; x + w <= COLS; x++) {
      if (!overlaps(x, y)) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}

export function newItem(widget: Widget, items: CanvasItem[]): CanvasItem {
  const { x, y } = findFreeSpot(items, widget.w, widget.h);
  return { widget, x, y, w: widget.w, h: widget.h };
}

/** Yalnızca test amaçlı sabit 4 kutu (?test_fixture=four_widgets). */
export function fixtureFourWidgets(): CanvasItem[] {
  const widgets: Widget[] = [
    { id: 'fx-countdown', type: 'countdown', title: 'Final Sınavı', accentColor: 'rose', w: 4, h: 3, targetIso: '2027-01-15T09:00:00+03:00', createdIso: '2026-12-01T00:00:00Z', showProgress: true, subtitle: 'YZM301 final' },
    { id: 'fx-todo', type: 'todo', title: 'Bugünkü Yapılacaklar', accentColor: 'blue', w: 4, h: 3, items: [
      { id: 't1', text: 'Kod yaz', done: true },
      { id: 't2', text: 'Video çek', done: false },
      { id: 't3', text: 'Formu doldur', done: false },
    ] },
    { id: 'fx-clock', type: 'clock', title: 'Tokyo Saati', accentColor: 'violet', w: 4, h: 2, city: 'Tokyo', timezone: 'Asia/Tokyo', format24h: true },
    { id: 'fx-metric', type: 'metric', title: 'Su İçme Hedefi', accentColor: 'emerald', w: 4, h: 3, value: 3, target: 8, unit: 'bardak', step: 1 },
  ];
  const pos = [[0, 0], [4, 0], [8, 0], [0, 3]];
  return widgets.map((widget, i) => ({ widget, x: pos[i][0], y: pos[i][1], w: widget.w, h: widget.h }));
}
