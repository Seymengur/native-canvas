import type { Accent } from './schema';

export interface AccentClasses {
  soft: string; // açık zemin
  text: string;
  bar: string; // ilerleme çubuğu dolgusu
  btn: string; // dolu buton
  ring: string;
  border: string;
  chip: string;
}

export const ACCENT_CLASSES: Record<Accent, AccentClasses> = {
  slate: { soft: 'bg-slate-100', text: 'text-slate-700', bar: 'bg-slate-600', btn: 'bg-slate-700 hover:bg-slate-800 text-white', ring: 'focus:ring-slate-400', border: 'border-slate-300', chip: 'bg-slate-100 text-slate-700' },
  blue: { soft: 'bg-blue-50', text: 'text-blue-700', bar: 'bg-blue-600', btn: 'bg-blue-600 hover:bg-blue-700 text-white', ring: 'focus:ring-blue-400', border: 'border-blue-300', chip: 'bg-blue-100 text-blue-700' },
  emerald: { soft: 'bg-emerald-50', text: 'text-emerald-700', bar: 'bg-emerald-600', btn: 'bg-emerald-600 hover:bg-emerald-700 text-white', ring: 'focus:ring-emerald-400', border: 'border-emerald-300', chip: 'bg-emerald-100 text-emerald-700' },
  amber: { soft: 'bg-amber-50', text: 'text-amber-700', bar: 'bg-amber-500', btn: 'bg-amber-500 hover:bg-amber-600 text-white', ring: 'focus:ring-amber-400', border: 'border-amber-300', chip: 'bg-amber-100 text-amber-700' },
  rose: { soft: 'bg-rose-50', text: 'text-rose-700', bar: 'bg-rose-600', btn: 'bg-rose-600 hover:bg-rose-700 text-white', ring: 'focus:ring-rose-400', border: 'border-rose-300', chip: 'bg-rose-100 text-rose-700' },
  violet: { soft: 'bg-violet-50', text: 'text-violet-700', bar: 'bg-violet-600', btn: 'bg-violet-600 hover:bg-violet-700 text-white', ring: 'focus:ring-violet-400', border: 'border-violet-300', chip: 'bg-violet-100 text-violet-700' },
};
