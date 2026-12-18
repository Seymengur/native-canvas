import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Widget } from '../lib/schema';
import { WidgetCard } from './WidgetCard';

interface Props {
  widget: Widget;
  kind: 'create' | 'edit';
  onConfirm: (w: Widget) => void;
  onCancel: () => void;
}

export function PreviewModal({ widget, kind, onConfirm, onCancel }: Props) {
  const [current, setCurrent] = useState<Widget>(widget);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Önizleme"
      data-testid="preview-modal"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
        <h2 className="text-lg font-semibold text-slate-900">
          {kind === 'edit' ? 'Değişikliği saklayayım mı?' : 'Saklayayım mı?'}
        </h2>
        <p className="mb-3 text-sm text-slate-500">Aşağıdaki canlı önizleme çalışıyor; denemekten çekinme.</p>
        <div className="mx-auto" style={{ height: Math.max(200, current.h * 85), maxWidth: 420 + (current.w - 3) * 20 }}>
          <WidgetCard widget={current} onChange={setCurrent} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <X size={16} /> Hayır, Vazgeç
          </button>
          <button
            onClick={() => onConfirm(current)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Check size={16} /> Evet, Sabitle
          </button>
        </div>
      </div>
    </div>
  );
}
