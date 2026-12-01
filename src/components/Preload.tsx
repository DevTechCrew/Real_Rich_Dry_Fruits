'use client';
import { useEffect } from 'react';
import { whenSettled } from '@/lib/ready';

// Gets the whole page ready before the visitor scrolls to it (Dec 2026 change request):
//   - while the preloader plays: the hero's live 3D (three.js and its module, the pouch, its die-cut, every cycled pack's
//     front and back), fetched into the HTTP cache at low priority, so it takes over the moment the preloader ends;
//   - once the page has loaded and the preloader is done: every image still waiting on loading="lazy" is fetched now
//     (the Our Range scenes, the dry fruits, the crate, the flat lay, the showcase...). The Our Range 3D packs ready
//     themselves at the same moment (components/PackStage.tsx).
const HERO = ['/models/pouch.glb', '/models/pouch-mask.png',
  ...['almonds', 'cashew', 'pistachio', 'raisins'].flatMap(s => [`/models/pack/${s}-front-m.webp`, `/models/pack/${s}-back-m.webp`])];

export default function Preload() {
  useEffect(() => {
    import('@/lib/stage3d').catch(() => {});
    for (const url of HERO) fetch(url, { priority: 'low' } as RequestInit).catch(() => {});
    whenSettled(() => {
      document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
      import('@/lib/packs3d').catch(() => {});
    });
  }, []);
  return null;
}
