'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import WaButton from './WaButton';
import ListControl from './ListControl';
import { Niche } from './kit';
import { hasJar, hasBack, jarArt, packLabel, packAlt, packageAlt, flatImage, type Product } from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';

// The top of a product page: the pack standing in its niche beside the details. Almonds, Cashew and Pistachio have a
// Pouch / Jar choice (it changes the picture, the enquiry and what goes on the list; /products/x/#jar opens on the jar)
// and a Front / Back switch, since their back labels are on file.
export default function ProductView({ p, children }: { p: Product; children: React.ReactNode }) {
  const [jar, setJar] = useState(false);
  const [back, setBack] = useState(false);
  useEffect(() => {
    const read = () => { if (hasJar(p) && location.hash === '#jar') setJar(true); };
    read(); window.addEventListener('hashchange', read); return () => window.removeEventListener('hashchange', read);
  }, [p]);
  const flat = flatImage(p, 'back');
  const shot = jar ? { src: jarArt[p.slug], alt: packageAlt(p, 'jar'), cls: '' }
    : back ? { src: flat.src, alt: packAlt(p, 'back'), cls: 'k-flat' }
    : { src: p.art, alt: packAlt(p), cls: '' };
  return (
    <div className="k-product">
      <div>
        <div className="k-stage">
          <Niche tint={p.tint}><img key={shot.src} className={shot.cls} src={shot.src} alt={shot.alt} decoding="async" /></Niche>
          <div className="k-ledge" />
        </div>
        <div className="k-under">
          {hasJar(p) && [false, true].map(v => <button key={String(v)} type="button" className="k-pill" aria-pressed={jar === v} onClick={() => { setJar(v); setBack(false); }}>{v ? 'Jar' : 'Pouch'}</button>)}
          {hasBack(p) && !jar && <button type="button" className="k-pill" aria-pressed={back} onClick={() => setBack(!back)}>{back ? 'Show front' : 'Show back'}</button>}
        </div>
      </div>
      <div>
        {children}
        <div className="k-actions">
          <WaButton className="btn big" href={waLink(productMessage(p.wa, packLabel(p, jar ? 'jar' : undefined)))} where={`product_${p.slug}${jar ? '_jar' : ''}`}>Message for price</WaButton>
          <ListControl p={p} jar={jar} className="big" />
        </div>
        <p className="k-more"><Link href="/bulk-orders/">Need a bulk quantity? Send a bulk enquiry</Link></p>
      </div>
    </div>
  );
}
