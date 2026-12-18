import { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { API_KEY_STORAGE, getStoredKey } from '../lib/api';

export function SettingsModal({ onClose, onSaved }: { onClose: () => void; onSaved: (msg: string) => void }) {
  const [key, setKey] = useState(getStoredKey());
  const save = () => {
    try {
      const k = key.trim();
      if (k) localStorage.setItem(API_KEY_STORAGE, k);
      else localStorage.removeItem(API_KEY_STORAGE);
      onSaved(k ? 'API anahtarı bu tarayıcıya kaydedildi.' : 'API anahtarı silindi.');
    } catch {
      onSaved('Anahtar kaydedilemedi (tarayıcı depolaması kapalı).');
    }
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Ayarlar">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><KeyRound size={18} /> Ayarlar</h2>
          <button aria-label="Kapat" onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
        </div>
        <label className="text-sm font-medium text-slate-700" htmlFor="gemini-key">Gemini API anahtarı</label>
        <input
          id="gemini-key"
          type="password"
          autoComplete="off"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="AIza…"
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-400"
        />
        <p className="mt-2 text-xs text-slate-500">
          Yalnızca sunucuda <code>GEMINI_API_KEY</code> tanımlı değilse kullanılır. Anahtar sadece bu tarayıcının
          <code> localStorage</code>'ında saklanır ve <code>x-gemini-api-key</code> başlığıyla proxy'ye iletilir.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">İptal</button>
          <button onClick={save} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Kaydet</button>
        </div>
      </div>
    </div>
  );
}
