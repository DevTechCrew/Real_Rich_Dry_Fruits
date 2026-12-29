// The building blocks of the Dec 2026 design for the pages the mockup did not cover: the green lattice hero, coloured
// bands with scalloped, zigzag or awning edges, Mughal niches with a sunburst, and paper cards. Styles: kit.css.
import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import type { Product } from '@/data/products';
import { productPath, packLabel } from '@/data/products';
import ListControl from '@/components/ListControl';

export type Tone = 'cream' | 'green' | 'maroon' | 'earth' | 'red';

export function PageHero({ title, text, children, art, next = 'cream' }: { title: ReactNode; text?: ReactNode; children?: ReactNode; art?: ReactNode; next?: Tone }) {
  return (
    <section className={`k-hero k-next-${next}`}>
      <div className="k-wrap">
        <h1>{title}</h1>
        {text && <p className="k-sub">{text}</p>}
        {children && <div className="k-actions">{children}</div>}
        {art}
      </div>
    </section>
  );
}

export function Band({ tone = 'cream', title, text, children, id, next, awning = false }: { tone?: Tone; title?: ReactNode; text?: ReactNode; children?: ReactNode; id?: string; next?: Tone; awning?: boolean }) {
  return (
    <section id={id} className={`k-band k-${tone}${next ? ` k-next-${next}` : ''}`}>
      {awning && <div className="k-awning" aria-hidden="true" />}
      <div className="k-wrap">
        {title && <h2>{title}</h2>}
        {text && <p className="k-sub">{text}</p>}
        {children}
      </div>
    </section>
  );
}

const ARCH = 'M30 500V250A37 37 0 0 1 48 185A37 37 0 0 1 88 130A37 37 0 0 1 140 90A37 37 0 0 1 195 62Q232 54 240 20Q248 54 285 62A37 37 0 0 1 340 90A37 37 0 0 1 392 130A37 37 0 0 1 432 185A37 37 0 0 1 450 250V500Z';
const RAYS = Array.from({ length: 36 }, (_, i) => i * 10);

/** The design's niche: a scalloped Mughal arch with a sunburst, with whatever stands in it. */
export function Niche({ tint, children, className = '' }: { tint: [string, string]; children?: ReactNode; className?: string }) {
  const id = `n${tint[0].slice(1)}`;
  return (
    <div className={`k-niche ${className}`} style={{ '--a': tint[0] } as CSSProperties}>
      <svg viewBox="0 0 480 500" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
        <clipPath id={id}><path d={ARCH} /></clipPath>
        <path d={ARCH} fill="none" stroke="#C8922B" strokeWidth="56" strokeLinejoin="round" />
        <path d={ARCH} fill="none" stroke="#FBF3E2" strokeWidth="50" strokeLinejoin="round" />
        <path d={ARCH} fill="none" stroke="#B92B22" strokeWidth="22" strokeLinecap="round" strokeDasharray="0 34" />
        <path d={ARCH} fill={tint[0]} />
        <g clipPath={`url(#${id})`} fill={tint[1]}>{RAYS.map(r => <path key={r} d="M240 300L218 -120H262Z" transform={`rotate(${r} 240 300)`} opacity={r % 20 ? 0 : 1} />)}</g>
        <circle cx="240" cy="330" r="150" fill="#F4D58A" />
        <circle cx="240" cy="330" r="132" fill="none" stroke="#C8922B" strokeWidth="4" strokeDasharray="0 16" strokeLinecap="round" />
      </svg>
      <div className="k-in">{children}</div>
    </div>
  );
}

/** The range as the design's shelf cabinet: each pack on a mustard shelf, its name and buttons beneath. */
export function Shelf({ items }: { items: Product[] }) {
  return (
    <ul className="k-shelf">
      {items.map(p => (
        <li key={p.slug}>
          <Link className="k-back" href={productPath(p)} tabIndex={-1} aria-hidden="true"><img src={p.art} alt="" loading="lazy" decoding="async" /></Link>
          <div className="k-edge">
            <h3><Link href={productPath(p)}>{p.name}</Link></h3>
            <p>{[p.hindi, packLabel(p)].filter(Boolean).join(' · ')}</p>
            <ListControl p={p} className="sm" />
          </div>
        </li>
      ))}
    </ul>
  );
}
