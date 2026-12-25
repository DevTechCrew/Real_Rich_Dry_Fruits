'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import PackMockup from './PackMockup';
import Pic from './Pic';
import WaButton from './WaButton';
import ListControl from './ListControl';
import { hasJar, packLabel, packagePhoto, packageAlt, type Product } from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';

// The top of a product page: the pack's pictures beside its details, and for Almonds, Cashew and Pistachio the
// Pouch / Jar choice, which changes the picture, the WhatsApp enquiry and what goes on the list. /products/x/#jar
// opens on the jar. `intro` and `children` are the server-rendered details and the rest of the picture column.
export default function ProductView({ p, intro, children }: { p: Product; intro: React.ReactNode; children: React.ReactNode }) {
  const [jar, setJar] = useState(false);
  useEffect(() => {
    const read = () => { if (hasJar(p) && location.hash === '#jar') setJar(true); };
    read(); window.addEventListener('hashchange', read); return () => window.removeEventListener('hashchange', read);
  }, [p]);
  const shot = hasJar(p) ? packagePhoto(p, 'jar') : null;
  return (
    <div className="pdp">
      <div className="pdp-media">
        {jar && shot
          ? <Pic key="jar" className="pdp-jar" src={shot.src} srcSet={shot.srcSet} sizes="(min-width: 880px) 52vw, calc(100vw - 32px)" width={shot.width} height={shot.height} alt={packageAlt(p, 'jar')} decoding="async" />
          : <PackMockup key={p.slug} p={p} eager sizes="(min-width: 1200px) 640px, (min-width: 880px) 52vw, calc(100vw - 32px)" />}
        {children}
      </div>
      <div className="pdp-info">
        {intro}
        {hasJar(p) && (
          <div className="pack-switch" role="group" aria-label={`${p.name} packaging`}>
            {[false, true].map(v => <button key={String(v)} type="button" aria-pressed={jar === v} onClick={() => setJar(v)}>{v ? 'Jar' : 'Pouch'}</button>)}
          </div>
        )}
        <div className="actions">
          <WaButton className="btn big" href={waLink(productMessage(p.wa, packLabel(p, jar ? 'jar' : undefined)))} where={`product_${p.slug}${jar ? '_jar' : ''}`}>Message for price</WaButton>
          <ListControl p={p} jar={jar} className="big" />
        </div>
        <p className="pdp-bulk"><Link className="link" href="/bulk-orders/">Need a bulk quantity? Send a bulk enquiry</Link></p>
      </div>
    </div>
  );
}
