'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { whenSettled } from '@/lib/ready';

// Gets the whole page ready before the visitor scrolls to it:
//   - while the preloader plays: the hero's live 3D (three.js, the pouch, its die-cut, every cycled pack's front and
//     back), loaded straight into the hero's own caches (stage3d.warm), so it takes over the moment the preloader ends
//     and nothing is downloaded twice;
//   - once the page has loaded and the preloader is done: every image still waiting on loading="lazy" is fetched now
//     (the Our Range scenes, the dry fruits, the crate, the flat lay, the showcase...); the Our Range 3D packs ready
//     themselves at the same moment, top first (components/PackStage.tsx, lib/packs3d.ts).
export default function Preload() {
  const path = usePathname();
  useEffect(() => {
    const home = path === '/';                             // the 3D (hero, Our range) is on Home only
    if (home) import('@/lib/stage3d').then(m => m.warm()).catch(() => {});
    whenSettled(() => {
      document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]:not([data-keep-lazy])').forEach(img => { img.loading = 'eager'; });
      if (home) import('@/lib/packs3d').catch(() => {});
    });
  }, [path]);
  return null;
}
