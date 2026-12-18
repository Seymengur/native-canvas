import { useState } from 'react';
import { GripHorizontal, Loader2, Send, Trash2, Wand2, X } from 'lucide-react';
import type { Widget } from '../lib/schema';
import { ACCENT_CLASSES } from '../lib/accent';
import { WidgetBody } from './widgets';

interface Props {
  widget: Widget;
  onChange: (w: Widget) => void;
  /** Tuval kartı: düzenle/sil ikonları görünür. Önizlemede verilmez. */
  onDelete?: () => void;
  onEdit?: (prompt: string) => Promise<void>;
}

export function WidgetCard({ widget, onChange, onDelete, onEdit }: Props) {
  const a = ACCENT_CLASSES[widget.accentColor];
  const [editing, setEditing] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const p = prompt.trim();
    if (!p || !onEdit || busy) return;
    setBusy(true);
    try {
      await onEdit(p);
      setPrompt('');
      setEditing(false);
    } catch {
      /* hata Canvas tarafında toast olarak gösterilir */
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      data-testid={`widget-${widget.type}`}
    >
      <div className={`h-1 shrink-0 ${a.bar}`} />
      <div className="flex shrink-0 items-center gap-1 px-3 pt-2">
        <div
          className={`${onDelete ? 'drag-handle cursor-grab active:cursor-grabbing' : ''} flex min-w-0 flex-1 items-center gap-1.5`}
          title={onDelete ? 'Sürükleyerek taşı' : undefined}
        >
          {onDelete && <GripHorizontal size={14} className="shrink-0 text-slate-300" />}
          <h3 className="truncate text-sm font-semibold text-slate-800">{widget.title}</h3>
        </div>
        {onEdit && (
          <button
            aria-label="AI ile Düzenle"
            title="AI ile Düzenle"
            onClick={() => setEditing((v) => !v)}
            className={`rounded-md p-1 hover:bg-slate-100 ${editing ? a.text : 'text-slate-400'}`}
          >
            <Wand2 size={15} />
          </button>
        )}
        {onDelete && (
          <button
            aria-label="Sil"
            title="Sil"
            onClick={onDelete}
            className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {editing && onEdit && (
        <div className="mx-3 mt-2 flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1.5">
          <input
            autoFocus
            value={prompt}
            maxLength={500}
            disabled={busy}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
              if (e.key === 'Escape') setEditing(false);
            }}
            placeholder="Örn. Buna ilerleme çubuğu ekle"
            className="min-w-0 flex-1 bg-transparent px-1 text-xs outline-none"
          />
          <button aria-label="Düzenlemeyi gönder" onClick={submit} disabled={busy} className={`rounded-md p-1.5 ${a.btn} disabled:opacity-50`}>
            {busy ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
          </button>
          <button aria-label="Kapat" onClick={() => setEditing(false)} className="p-1 text-slate-400 hover:text-slate-600">
            <X size={12} />
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-hidden p-3">
        <WidgetBody widget={widget} onChange={onChange} />
      </div>
    </div>
  );
}
