'use client';
import { useRef, useState } from 'react';
import Pic from './Pic';
import type { Photo } from '@/data/products';

// The product page's other packaging photographs (Dec 2026 Mockup ZIP: jar, luxury pouch, box, label), under "The
// pack". Each opens at full size in a dialog: the native <dialog>, so Escape closes it and focus returns to the
// picture that opened it; the close button or a click outside the picture closes it too.
export type GalleryItem = { key: string; label: string; alt: string; photo: Photo };
export default function PackGallery({ items }: { items: GalleryItem[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<GalleryItem | null>(null);
  const show = (it: GalleryItem) => { setOpen(it); ref.current?.showModal(); };
  return (<>
    <div className="pdp-alts">
      {items.map(it => (
        <button key={it.key} type="button" className="pdp-alt" onClick={() => show(it)} aria-haspopup="dialog" aria-label={`${it.alt}: view full size`}>
          <Pic src={it.photo.src} srcSet={it.photo.srcSet} sizes="(min-width: 1200px) 300px, (min-width: 880px) 25vw, calc(50vw - 24px)"
            width={it.photo.width} height={it.photo.height} alt="" loading="lazy" decoding="async" />
          <span>{it.label}</span>
        </button>
      ))}
    </div>
    <dialog ref={ref} className="lightbox" aria-label={open ? `${open.alt}, full size` : 'Packaging photograph'}
      onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }} onClose={() => setOpen(null)}>
      {open && (
        <figure>
          <Pic src={open.photo.src} width={open.photo.width} height={open.photo.height} alt={open.alt} decoding="async" />
          <figcaption>{open.label}</figcaption>
        </figure>
      )}
      <button type="button" className="lightbox-close" onClick={() => ref.current?.close()} aria-label="Close">×</button>
    </dialog>
  </>);
}
