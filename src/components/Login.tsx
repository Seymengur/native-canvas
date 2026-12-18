import { useState } from 'react';
import { LayoutDashboard } from 'lucide-react';

export function Login({ onLogin }: { onLogin: (user: string) => void }) {
  const [name, setName] = useState('');
  const submit = () => {
    const u = name.trim().toLowerCase().replace(/[^a-z0-9çğıöşü_.-]/gi, '').slice(0, 30);
    if (u) onLogin(u);
  };
  return (
    <div className="dot-grid flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-xl"
      >
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
          <LayoutDashboard size={22} />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">AI-Native Tuval</h1>
        <p className="mt-1 text-sm text-slate-500">Niyetini yaz, tuvalin kendini kursun. Devam etmek için kullanıcı adını gir.</p>
        <input
          data-testid="username-input"
          autoFocus
          value={name}
          maxLength={30}
          onChange={(e) => setName(e.target.value)}
          placeholder="Kullanıcı adı"
          className="mt-6 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-slate-400"
        />
        <button
          data-testid="login-submit"
          type="submit"
          disabled={!name.trim()}
          className="mt-3 w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
        >
          Giriş Yap
        </button>
        <p className="mt-4 text-center text-xs text-slate-400">Veriler yalnızca bu tarayıcıda saklanır.</p>
      </form>
    </div>
  );
}
