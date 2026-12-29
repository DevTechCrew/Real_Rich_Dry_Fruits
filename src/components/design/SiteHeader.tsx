/* eslint-disable */
// @ts-nocheck
'use client';
// The site's header (Dec 2026 design): the hanging logo, the scalloped edge, the phone menu. It also makes the
// design's plain links behave like the rest of the site: pages change without a reload (so the preloader does not
// replay) and WhatsApp clicks are counted.
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { headerMarkup } from './markup';
import { track } from '@/lib/analytics';
import './design.css';

export default function SiteHeader() {
  const [menu, setMenu] = useState(false);
  const router = useRouter(), path = usePathname();
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!menu) return;
    const key = (e) => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [menu]);
  useEffect(() => {
    const click = (e) => {
      const a = e.target.closest?.('.rr a[href]');
      if (!a) return;
      if (a.closest('.r-phone')) setMenu(false);
      const href = a.getAttribute('href');
      if (href.startsWith('https://wa.me/')) return track('whatsapp_click', { location: 'design' });
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      // same-page section links are handled by components/Interactions.tsx
      const u = new URL(a.href);
      if (!href.startsWith('/') || (u.pathname === location.pathname && u.hash)) return;
      e.preventDefault(); router.push(href);
    };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, [router]);
  return <div className="rr">{headerMarkup({ menuOpen: menu, toggleMenu: () => setMenu(!menu) })}</div>;
}
