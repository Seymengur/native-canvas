import { useEffect, useState } from 'react';

let frozen: number | null = null;

export function setFixedNow(iso: string | null) {
  const t = iso ? Date.parse(iso) : NaN;
  frozen = Number.isNaN(t) ? null : t;
}
export const isFrozen = () => frozen !== null;
export const now = () => (frozen ?? Date.now());
export const referenceIso = () => new Date(now()).toISOString();

/** Saniyelik canlı zaman; fixed_now verilmişse donuk kalır (deterministik testler). */
export function useNow(intervalMs = 1000): number {
  const [t, setT] = useState(now());
  useEffect(() => {
    if (isFrozen()) return;
    const id = setInterval(() => setT(now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return t;
}
