'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Scroll effects (parallax nuts, timeline, same-page section links). No custom cursor, and nothing follows the pointer.
export default function Interactions() {
  const path = usePathname();
  useEffect(() => {
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ticking = false; let raf1 = 0;
    const speeds = Array.from(document.querySelectorAll<HTMLElement>('[data-speed]'));
    const timelines = Array.from(document.querySelectorAll<HTMLElement>('.steps'));
    const onScroll = () => { if (ticking) return; ticking = true; raf1 = requestAnimationFrame(() => {
      ticking = false; const vh = innerHeight;
      if (!reduce && innerWidth >= 1280) speeds.forEach(el => {
        const r = el.parentElement!.getBoundingClientRect(); const c = r.top + r.height / 2 - vh / 2;
        el.style.transform = `translate3d(0,${(-c * parseFloat(el.dataset.speed!)).toFixed(1)}px,0)`;
      });
      timelines.forEach(s => {
        const r = s.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (vh * 0.78 - r.top) / r.height));
        s.style.setProperty('--tl', p.toFixed(3));
        const li = s.querySelectorAll('li'); li.forEach((x, i) => x.classList.toggle('on', p >= i / li.length + 0.03));
      });
    }); };
    onScroll(); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    // Links to a section on this page (such as "See our range") glide there instead of jumping.
    // Capture phase, so Next's <Link> sees the click as handled and skips its own navigation.
    const toSection = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const u = new URL(a.href); const el = u.pathname === location.pathname && u.hash ? document.getElementById(u.hash.slice(1)) : null;
      if (!el) return;
      e.preventDefault(); el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    };
    document.addEventListener('click', toSection, true);

    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); document.removeEventListener('click', toSection, true); cancelAnimationFrame(raf1); };
  }, [path]);
  return null;
}
