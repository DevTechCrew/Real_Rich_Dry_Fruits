'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { whenSettled } from '@/lib/ready';

// Gets the whole page ready before the visitor scrolls to it: once the page has loaded and the preloader is done,
// every image still waiting on loading="lazy" is fetched now (on Home: the catalog's photographs, every spotlight
// picture so a product or Pouch / Jar change is instant, the harvests; elsewhere the pictures below the fold).
// Home no longer has 3D (Dec 2026 redesign), so nothing three.js is loaded on any page.
export default function Preload() {
  const path = usePathname();
  useEffect(() => {
    whenSettled(() => {
      document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]:not([data-keep-lazy])').forEach(img => { img.loading = 'eager'; });
    });
  }, [path]);
  return null;
}
