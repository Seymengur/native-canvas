import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary:', error, info);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow">
          <h1 className="text-lg font-semibold text-slate-900">Bir şeyler ters gitti</h1>
          <p className="mt-2 text-sm text-slate-500">Uygulama beklenmeyen bir hatayla karşılaştı. Verileriniz korunuyor.</p>
          <button onClick={() => location.reload()} className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">
            Sayfayı yenile
          </button>
        </div>
      </div>
    );
  }
}
