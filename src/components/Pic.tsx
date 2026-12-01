import type { ImgHTMLAttributes } from 'react';
import { avifOf } from '@/lib/formats';

// An <img> that the browser serves as AVIF where it can (smaller, just as sharp: scripts/avif.py) and as WebP
// otherwise. srcSet entries are WebP paths ("/a-960.webp 960w, ..."); the AVIF set is offered only if every entry has
// an AVIF copy, so the two sets always describe the same sizes.
type Props = ImgHTMLAttributes<HTMLImageElement> & { src: string; srcSet?: string };
export default function Pic({ src, srcSet, sizes, ...img }: Props) {
  const list = (srcSet ?? `${src} 1x`).split(',').map(s => s.trim().split(/\s+/));
  const avifs = list.map(([u, d]) => { const a = avifOf(u); return a ? `${a} ${d ?? ''}`.trim() : null; });
  const avif = avifs.every(Boolean) ? avifs.join(', ') : null;
  return (
    <picture style={{ display: 'contents' }}>
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} />}
      <img src={src} srcSet={srcSet} sizes={sizes} {...img} />
    </picture>
  );
}
