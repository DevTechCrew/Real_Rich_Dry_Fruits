'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './home.module.css';
import Pic from '@/components/Pic';
import WaButton from '@/components/WaButton';
import { ArrowRightIcon } from '@/components/Icons';
import {
  products, categories, productPath, mainPhoto, packagePhoto, hasJar, packLabel, packageAlt, packAlt, viewLabel,
  type Category, type PackageView, type Photo, type Product,
} from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';

// The interactive parts of Home (Dec 2026 change request); the page around them is src/app/page.tsx.
//   Range: "Our range" as a split catalog. Category filters, a numbered list of the products (buttons), the selected
//   product in a large spotlight (sticky on wide screens) and every product's photograph in a 5 x 2 grid below.
//   Almonds, Cashew and Pistachio, the products with a jar photograph, get a Pouch / Jar switch above their picture;
//   it changes the picture, the pack named in the list and the WhatsApp enquiry (the jar is never given a weight: the
//   photographs show none). Every other product shows its main photograph.
//   QualitySteps: the four steps of "Our quality", one shown at a time.

type Filter = 'all' | Category;
type Shot = { photo: Photo; alt: string; fit: 'cover' | 'contain' };

// The spotlight is the right 3/5 of the catalog (the .wrap less a 4% gap); full width below 800 px.
const SPOT_SIZES = '(min-width: 2200px) 830px, (min-width: 1680px) 740px, (min-width: 1160px) 645px, (min-width: 800px) 56vw, calc(100vw - 40px)';
// Five thumbnails across (two below 700 px), 1rem apart in a 0.5rem padded grid.
const THUMB_SIZES = '(min-width: 2200px) 270px, (min-width: 1680px) 240px, (min-width: 1160px) 208px, (min-width: 700px) 19vw, calc(50vw - 36px)';
const counts = Object.fromEntries(categories.map(c => [c.id, products.filter(p => p.category === c.id).length])) as Record<Category, number>;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const number = (p: Product) => String(products.indexOf(p) + 1).padStart(2, '0');

/** What the spotlight shows: the alternate pouch or jar photograph where there is a choice, else the main photograph. */
function shotFor(p: Product, view: PackageView | null): Shot {
  if (view && hasJar(p)) return { photo: packagePhoto(p, view), alt: packageAlt(p, view), fit: 'contain' };
  return { photo: mainPhoto(p), alt: packAlt(p), fit: 'cover' };
}
const allShots = products.flatMap(p => hasJar(p) ? [shotFor(p, 'pouch'), shotFor(p, 'jar')] : [shotFor(p, null)]);

/** The spotlight picture. The one showing stays until the next has loaded, then the next fades in over it (280 ms;
 *  at once with reduced motion), so a change never flashes an empty frame. */
function SpotImage({ shot }: { shot: Shot }) {
  const [shown, setShown] = useState(shot);
  const [next, setNext] = useState<Shot | null>(null);
  const [on, setOn] = useState(false);
  const pending = useRef<Shot | null>(null);                // the picture on its way in, for the timer below
  useEffect(() => {
    setOn(false);
    pending.current = shot.photo.src === shown.photo.src ? null : shot;
    setNext(pending.current);
  }, [shot.photo.src]); // eslint-disable-line react-hooks/exhaustive-deps
  // The incoming picture fades in once it is decoded (never a blank picture), and becomes the shown one when its fade
  // ends, or at the latest 600 ms after it was ready (a hidden tab runs no animation frames and fires no transitionend);
  // only if it is still the one on its way in.
  const settle = (src: string) => {
    const n = pending.current;
    if (!n || n.photo.src !== src) return;
    pending.current = null; setShown(n); setNext(null); setOn(false);
  };
  const img = (s: Shot, extra = '') => ({
    src: s.photo.src, srcSet: s.photo.srcSet, sizes: SPOT_SIZES, width: s.photo.width, height: s.photo.height,
    className: `${styles[s.fit]} ${extra}`, decoding: 'async' as const,
  });
  return (
    <div className={styles.frame}>
      <Pic key={shown.photo.src} {...img(shown)} alt={next ? '' : shown.alt} aria-hidden={next ? true : undefined} loading="lazy" />
      {next && <Pic key={next.photo.src} {...img(next, `${styles.incoming} ${on ? styles.on : ''}`)} alt={next.alt}
        onLoad={e => {
          const src = next.photo.src, im = e.currentTarget;
          if (reduced()) return settle(src);
          im.decode().catch(() => {}).then(() => {
            if (pending.current?.photo.src !== src) return;
            requestAnimationFrame(() => setOn(true));
            window.setTimeout(() => settle(src), 600);
          });
        }}
        onTransitionEnd={() => settle(next.photo.src)} onError={() => settle(next.photo.src)} />}
    </div>
  );
}

export function Range() {
  const [filter, setFilter] = useState<Filter>('all');
  const [slug, setSlug] = useState('almonds');
  const [view, setView] = useState<PackageView | null>('pouch');
  const listRef = useRef<HTMLOListElement>(null);
  const catalogRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const shown = filter === 'all' ? products : products.filter(p => p.category === filter);
  const p = products.find(x => x.slug === slug)!;
  const choice = hasJar(p) ? view ?? 'pouch' : null;      // Pouch by default; no choice for the others
  const pack = packLabel(p, choice ?? undefined);

  const select = (q: Product) => { if (q.slug !== slug) { setSlug(q.slug); setView(hasJar(q) ? 'pouch' : null); } };
  const chooseFilter = (f: Filter) => {
    setFilter(f);
    const list = f === 'all' ? products : products.filter(x => x.category === f);
    if (!list.some(x => x.slug === slug)) select(list[0]);
  };
  // Below 800 px the list is a sideways row: keep the selected product in view there.
  useEffect(() => {
    const list = listRef.current, row = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !row || getComputedStyle(list).overflowX !== 'auto') return;
    const left = row.offsetLeft - list.offsetLeft - 20;
    if (row.offsetLeft - list.offsetLeft < list.scrollLeft || left + row.offsetWidth + 40 > list.scrollLeft + list.clientWidth)
      list.scrollTo({ left, behavior: reduced() ? 'auto' : 'smooth' });
  }, [slug, filter]);
  // A thumbnail picks the product and brings the spotlight back into view if it is out of sight.
  const fromThumb = (q: Product) => {
    select(q);
    const wide = window.matchMedia('(min-width: 800px)').matches;
    const target = wide ? catalogRef.current : spotRef.current;
    if (!target) return;
    const top = target.getBoundingClientRect().top;
    if (top < 100 || top > window.innerHeight * 0.45) target.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  };

  return (<>
    <div className={styles.rangeHead}>
      <h2 id="range-title" className={styles.sectionTitle}>Our range</h2>
      <div className={styles.filters} role="group" aria-label="Show products by category">
        {([{ id: 'all', label: 'All varieties' }, ...categories] as { id: Filter; label: string }[]).map(c => (
          <button key={c.id} type="button" className={styles.filter} aria-pressed={filter === c.id} onClick={() => chooseFilter(c.id)}>
            {c.label} <span className={styles.count}>({c.id === 'all' ? products.length : counts[c.id]})</span>
          </button>
        ))}
      </div>
    </div>

    <div className={styles.catalog} ref={catalogRef}>
      <ol className={styles.list} ref={listRef} aria-label="Products">
        {shown.map(q => {
          const sel = q.slug === slug;
          return (
            <li key={q.slug}>
              <button type="button" className={styles.row} aria-pressed={sel} aria-controls="range-spotlight" onClick={() => select(q)}>
                <span className={styles.num} aria-hidden="true">{number(q)}</span>
                <span className={styles.rowText}>
                  <span className={styles.rowName}>{q.name}</span>
                  <span className={styles.rowMeta}>{[q.hindi, sel ? pack : packLabel(q)].filter(Boolean).join(' · ')}</span>
                </span>
                <ArrowRightIcon className={`ic ${styles.rowArrow}`} />
              </button>
            </li>
          );
        })}
      </ol>

      <div className={styles.spot} id="range-spotlight" ref={spotRef}>
        <div className={styles.switchSlot}>
          {choice ? (
            <div className={styles.switch} role="group" aria-label={`${p.name} packaging`}>
              {(['pouch', 'jar'] as const).map(v => (
                <button key={v} type="button" aria-pressed={choice === v} onClick={() => setView(v)}>{viewLabel[v]}</button>
              ))}
            </div>
          ) : <span className={styles.packNote}>{pack}</span>}
        </div>
        <SpotImage shot={shotFor(p, choice)} />
        <div className={styles.spotBody}>
          <div aria-live="polite">
            <h3 className={styles.spotTitle}><Link href={productPath(p)}>{p.name}</Link></h3>
            <p className={styles.spotMeta}>{[p.hindi, pack].filter(Boolean).join(' · ')}</p>
          </div>
          <p className={styles.spotText}>{p.blurb}</p>
          <div>
            <WaButton className={styles.waBtn} href={waLink(productMessage(p.wa, pack))} where={`range_${p.slug}${choice === 'jar' ? '_jar' : ''}`}>
              Message for price
            </WaButton>
          </div>
        </div>
      </div>
    </div>

    <ul className={styles.thumbs} aria-label="Product photographs">
      {shown.map(q => {
        const m = mainPhoto(q);
        return (
          <li key={q.slug}>
            <button type="button" className={styles.thumb} aria-pressed={q.slug === slug} onClick={() => fromThumb(q)}>
              <Pic src={m.src} srcSet={m.srcSet} sizes={THUMB_SIZES} width={m.width} height={m.height} alt={packAlt(q)} loading="lazy" decoding="async" />
            </button>
          </li>
        );
      })}
    </ul>

    {/* Every spotlight picture, out of sight: fetched once the page has settled (components/Preload.tsx turns these
        lazy images eager), at the size the spotlight will ask for, so a product or packaging change is instant. */}
    <div className={styles.warm} aria-hidden="true">
      {allShots.map(s => <Pic key={s.photo.src} src={s.photo.src} srcSet={s.photo.srcSet} sizes={SPOT_SIZES} width={s.photo.width} height={s.photo.height} alt="" loading="lazy" decoding="async" />)}
    </div>
  </>);
}

const steps = [
  { t: 'Sourcing', d: 'We buy directly from the regions where each variety grows.', icon: 'origin' },
  { t: 'Hand sorting', d: 'We check each piece by hand and remove broken pieces.', icon: 'hand-picked' },
  { t: 'Grading', d: 'We sort the kernels by size and quality before packing.', icon: 'premium' },
  { t: 'Packing', d: 'We seal each pack to preserve its natural aroma and crunch.', icon: 'fresh' },
];

export function QualitySteps() {
  const [i, setI] = useState(0);
  const s = steps[i];
  return (
    <div className={styles.qualityGrid}>
      <div>
        <h2 id="quality-title" className={styles.sectionTitle}>Our quality</h2>
        <ol className={`${styles.list} ${styles.qualityList}`} aria-label="Quality steps">
          {steps.map((x, k) => (
            <li key={x.t}>
              <button type="button" className={styles.row} aria-pressed={i === k} aria-controls="quality-step" onClick={() => setI(k)}>
                <span className={styles.num} aria-hidden="true">{String(k + 1).padStart(2, '0')}</span>
                <span className={styles.rowText}><span className={styles.rowName}>{x.t}</span></span>
                <ArrowRightIcon className={`ic ${styles.rowArrow}`} />
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.qualityPanel} id="quality-step" aria-live="polite">
        {/* All four medallions are in place (small files), so changing step never waits for one to load */}
        <div className={styles.qualityIcons} aria-hidden="true">
          {steps.map((x, k) => <img key={x.icon} className={k === i ? styles.on : ''} src={`/images/studio/icons/${x.icon}.webp`} alt="" width={160} height={148} decoding="async" />)}
        </div>
        <div key={s.t} className={styles.qualityText}>
          <h3>{s.t}</h3>
          <p>{s.d}</p>
        </div>
        <Link className={styles.goldLink} href="/quality/">Our quality standards <ArrowRightIcon /></Link>
      </div>
    </div>
  );
}
