import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Sparkles } from 'lucide-react';

interface Props {
  busy: boolean;
  onSubmit: (prompt: string) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SpeechRec: any = typeof window !== 'undefined' ? (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition : undefined;

export function CommandBar({ busy, onSubmit }: Props) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recRef = useRef<any>(null);

  useEffect(() => () => recRef.current?.abort?.(), []);

  const submit = () => {
    const p = text.trim();
    if (!p || busy) return;
    onSubmit(p);
    setText('');
  };

  const toggleMic = () => {
    if (!SpeechRec) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      const t = e.results?.[0]?.[0]?.transcript;
      if (t) setText((prev) => (prev ? `${prev} ${t}` : t));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
      <div className="pointer-events-auto flex w-full max-w-2xl items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 pl-4 shadow-xl backdrop-blur">
        <Sparkles size={18} className="shrink-0 text-violet-500" />
        <input
          data-testid="command-input"
          value={text}
          maxLength={500}
          disabled={busy}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Tuvaline ne eklemek istersin?"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
        {SpeechRec && (
          <button
            aria-label={listening ? 'Dinlemeyi durdur' : 'Sesle söyle'}
            title="Sesle söyle (tr-TR)"
            onClick={toggleMic}
            disabled={busy}
            className={`rounded-xl p-2.5 ${listening ? 'animate-pulse bg-rose-100 text-rose-600' : 'text-slate-500 hover:bg-slate-100'}`}
          >
            {listening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        )}
        <button
          data-testid="command-submit"
          onClick={submit}
          disabled={busy || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {busy ? 'Düşünüyor…' : 'Oluştur'}
        </button>
      </div>
    </div>
  );
}
