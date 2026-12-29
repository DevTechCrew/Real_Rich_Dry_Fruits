'use client';
import { useEffect, useState } from 'react';
import { change, clearList, listMessage, listRows, useList } from '@/lib/list';
import { usePathname } from 'next/navigation';
import { waLink } from '@/lib/whatsapp';
import WaButton from './WaButton';

// The enquiry list at the foot of every page, once something is on it: how many packs, the list itself (to change or
// clear), and one button that sends it all to Real Rich on WhatsApp.
export default function OrderBar() {
  const list = useList();
  const home = usePathname() === '/';                 // Home shows the list on its own scale
  const [open, setOpen] = useState(false);
  const rows = listRows(list);
  const count = rows.reduce((n, r) => n + r.qty, 0);
  useEffect(() => { if (!count) setOpen(false); }, [count]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [open]);
  if (!count || home) return null;
  return (
    <div className="orderbar" role="region" aria-label="My enquiry list">
      {open && (
        <div className="orderbar-panel" id="order-list">
          <ul>{rows.map(r => (
            <li key={r.key}>
              <span><b>{r.name}</b><small>{r.pack}</small></span>
              <span className="stepper">
                <button type="button" onClick={() => change(r.key, -1)} aria-label={`One ${r.name} less`}>−</button>
                <span>{r.qty}</span>
                <button type="button" onClick={() => change(r.key, 1)} aria-label={`One ${r.name} more`}>+</button>
              </span>
            </li>
          ))}</ul>
          <button type="button" className="orderbar-clear" onClick={clearList}>Clear list</button>
        </div>
      )}
      <div className="orderbar-row">
        <button type="button" className="orderbar-toggle" aria-expanded={open} aria-controls="order-list" onClick={() => setOpen(!open)}>
          {count} {count === 1 ? 'pack' : 'packs'} on your list <span aria-hidden="true">{open ? '▾' : '▴'}</span>
        </button>
        <WaButton className="btn" href={waLink(listMessage(list))} where="order_list">Ask price</WaButton>
      </div>
    </div>
  );
}
