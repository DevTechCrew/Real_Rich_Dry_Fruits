'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import WaButton from './WaButton';
import ListControl from './ListControl';
import { Niche } from './kit';
import { hasJar, jarArt, packLabel, packAlt, packageAlt, type Product } from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';

// The top of a product page: the pack standing in its niche beside the details. Almonds, Cashew and Pistachio have a
// Pouch / Jar choice (it changes the picture, the enquiry and what goes on the list; /products/x/#jar opens on the jar).
export default function ProductView({ p, children }: { p: Product; children: React.ReactNode }) {
  const [jar, setJar] = useState(false);
  useEffect(() => {
    const read = () => { if (hasJar(p) && location.hash === '#jar') setJar(true); };
    read(); window.addEventListener('hashchange', read); return () => window.removeEventListener('hashchange', read);
  }, [p]);
  const shot = jar ? { src: jarArt[p.slug], alt: packageAlt(p, 'jar') }
    : { src: p.art, alt: packAlt(p) };
  return (
    <div className="k-product">
      <div>
        <div className="k-stage">
          <Niche tint={p.tint}><img key={shot.src} src={shot.src} alt={shot.alt} decoding="async" /></Niche>
          <div className="k-ledge" />
        </div>
        {hasJar(p) && <div className="k-under">
          {[false, true].map(v => <button key={String(v)} type="button" className="k-pill" aria-pressed={jar === v} onClick={() => setJar(v)}>{v ? 'Jar' : 'Pouch'}</button>)}
        </div>}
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
