'use client';
import { useSyncExternalStore } from 'react';
import { products, packLabel, type Product } from '@/data/products';

// The visitor's enquiry list (Dec 2026): several products, one WhatsApp message. Kept in this browser only
// (localStorage, so it survives moving between pages and a reload). A key is a product slug, or "slug:jar".
export type List = Record<string, number>;
const KEY = 'rr-list';
const EMPTY: List = {};
let cache: List | null = null;
const listeners = new Set<() => void>();

const known = (key: string) => {
  const [slug, view] = key.split(':');
  return products.some(p => p.slug === slug) && (view === undefined || view === 'jar');
};
function read(): List {
  if (cache) return cache;
  cache = EMPTY;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as List;
    cache = Object.fromEntries(Object.entries(raw).filter(([k, n]) => known(k) && Number.isInteger(n) && n > 0));
  } catch { /* storage blocked or damaged: start empty */ }
  return cache;
}
function write(next: List) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* the list still works for this visit */ }
  listeners.forEach(f => f());
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  const other = (e: StorageEvent) => { if (e.key === KEY) { cache = null; f(); } };
  window.addEventListener('storage', other);
  return () => { listeners.delete(f); window.removeEventListener('storage', other); };
};

export const useList = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export function change(key: string, by: number) {
  const next = { ...read() };
  const n = Math.min(99, (next[key] || 0) + by);
  if (n > 0) next[key] = n; else delete next[key];
  write(next);
}
export const clearList = () => write(EMPTY);

export const listKey = (p: Product, jar = false) => jar ? `${p.slug}:jar` : p.slug;
/** The list in the products' own order, each with its name and pack as words. */
export const listRows = (list: List) => products.flatMap(p => [false, true].flatMap(jar => {
  const key = listKey(p, jar), qty = list[key];
  return qty ? [{ key, qty, name: p.name, pack: packLabel(p, jar ? 'jar' : undefined) }] : [];
}));
export const listMessage = (list: List) =>
  `Hi Real Rich, I'd like the price for:\n${listRows(list).map(r => `${r.qty} x ${r.name} (${r.pack})`).join('\n')}`;
