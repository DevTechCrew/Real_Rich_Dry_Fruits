'use client';
import { change, listKey, useList } from '@/lib/list';
import type { Product } from '@/data/products';

/** "Add to list", which becomes a − n + stepper once the product is on the list. */
export default function ListControl({ p, jar = false, className = '' }: { p: Product; jar?: boolean; className?: string }) {
  const key = listKey(p, jar);
  const qty = useList()[key] || 0;
  const what = jar ? `${p.name} jar` : p.name;
  if (!qty) return <button type="button" className={`btn ghost ${className}`} onClick={() => change(key, 1)} aria-label={`Add ${what} to my list`}>Add to list</button>;
  return (
    <div className={`stepper ${className}`} role="group" aria-label={`${what} on my list`}>
      <button type="button" onClick={() => change(key, -1)} aria-label={`One ${what} less`}>−</button>
      <span aria-live="polite">{qty} on list</span>
      <button type="button" onClick={() => change(key, 1)} aria-label={`One ${what} more`}>+</button>
    </div>
  );
}
