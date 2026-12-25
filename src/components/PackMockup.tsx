'use client';
import { useState } from 'react';
import Link from 'next/link';
import { type Product, type Side, mockup, packAlt, hasBack } from '@/data/products';
import Pic from './Pic';

// A pack in its studio mockup, front and back (Nov 2026 change request). The two renders share one scene and one frame,
// so revealing the back only changes the print on the pack: the back fades in over the front, and the card never moves.
//   - mouse: the back shows while the pointer is over the image;
//   - touch and keyboard: the Front / Back switch (a choice made there wins over hover until the pointer leaves);
//   - images: a srcset over every exported width, so the browser picks the sharpest file for the display size, the
//     screen's density and the zoom level; nothing on them moves or scales, so the print stays crisp.
export default function PackMockup({ p, sizes, href, eager = false, toggle = true, className = '' }: {
  p: Product; sizes: string; href?: string; eager?: boolean; toggle?: boolean; className?: string;
}) {
  const [side, setSide] = useState<Side>('front');
  const [hover, setHover] = useState(false);
  const [chosen, setChosen] = useState(false);              // the switch was used: hover waits until the pointer leaves
  const backed = hasBack(p);                                 // no real back on file: front only, no switch
  const shown: Side = !backed ? 'front' : hover && !chosen ? 'back' : side;
  const f = mockup(p, 'front'), b = mockup(p, 'back');
  const images = (
    <>
      <Pic className="mock-img" src={f.src} srcSet={f.srcSet} sizes={sizes} width={f.width} height={f.height}
        alt={packAlt(p)} aria-hidden={shown === 'back'} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
      {backed && <Pic className="mock-img mock-back" src={b.src} srcSet={b.srcSet} sizes={sizes} width={b.width} height={b.height}
        alt={packAlt(p, 'back')} aria-hidden={shown === 'front'} loading="lazy" decoding="async" />}
    </>
  );
  return (
    <div className={`mock ${className}`} data-side={shown} style={{ aspectRatio: `${f.width} / ${f.height}` }}
      onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(true); }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') { setHover(false); setChosen(false); } }}>
      {href ? <Link className="mock-link" href={href} aria-label={`${p.name}, ${p.size}: view product`}>{images}</Link> : images}
      {toggle && backed && (
        <div className="side-toggle" role="group" aria-label={`Show the ${p.name} pack`}>
          {(['front', 'back'] as const).map(s => (
            <button key={s} type="button" aria-pressed={shown === s} onClick={() => { setSide(s); setChosen(true); }}>
              {s === 'front' ? 'Front' : 'Back'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
