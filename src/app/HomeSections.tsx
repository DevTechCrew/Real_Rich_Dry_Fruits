'use client';
import { useState } from 'react';
import Link from 'next/link';
import styles from './home.module.css';
import Pic from '@/components/Pic';
import WaButton from '@/components/WaButton';
import ListControl from '@/components/ListControl';
import { ArrowRightIcon } from '@/components/Icons';
import { products, categories, productPath, mainPhoto, hasJar, packLabel, type Category } from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';

// The interactive parts of Home; the page around them is src/app/page.tsx.
//   Range: every product once, in one grid with category filters. Each card asks its price on WhatsApp or goes on the
//   visitor's list (components/OrderBar.tsx sends the list). The Pouch / Jar choice is on the product page.
//   QualitySteps: the four steps of "Our quality", one shown at a time.

type Filter = 'all' | Category;

// Five across on wide screens, two below 900 px. The photograph is shown square, so it is chosen 1.5x the card's width.
const CARD_SIZES = '(min-width: 2200px) 410px, (min-width: 1680px) 370px, (min-width: 900px) 320px, 75vw';
const counts = Object.fromEntries(categories.map(c => [c.id, products.filter(p => p.category === c.id).length])) as Record<Category, number>;

export function Range() {
  const [filter, setFilter] = useState<Filter>('all');
  const shown = filter === 'all' ? products : products.filter(p => p.category === filter);
  return (<>
    <div className={styles.rangeHead}>
      <h2 id="range-title" className={styles.sectionTitle}>Our range</h2>
      <div className={styles.filters} role="group" aria-label="Show products by category">
        {([{ id: 'all', label: 'All varieties' }, ...categories] as { id: Filter; label: string }[]).map(c => (
          <button key={c.id} type="button" className={styles.filter} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>
            {c.label} <span className={styles.count}>({c.id === 'all' ? products.length : counts[c.id]})</span>
          </button>
        ))}
      </div>
    </div>
    <p className={styles.rangeNote}>Prices change with the season. Ask about one pack, or add several to your list and send them together on WhatsApp.</p>

    <ul className={styles.grid}>
      {shown.map(p => {
        const m = mainPhoto(p);
        return (
          <li key={p.slug} className={styles.card}>
            <Link className={styles.cardPhoto} href={productPath(p)} tabIndex={-1} aria-hidden="true">
              <Pic src={m.src} srcSet={m.srcSet} sizes={CARD_SIZES} width={m.width} height={m.height} alt="" loading="lazy" decoding="async" />
            </Link>
            <h3 className={styles.cardName}><Link href={productPath(p)}>{p.name}</Link></h3>
            <p className={styles.cardMeta}>{[p.hindi, packLabel(p)].filter(Boolean).join(' · ')}</p>
            {hasJar(p) && <p className={styles.cardJar}><Link href={`${productPath(p)}#jar`}>Also in a jar</Link></p>}
            <div className={styles.cardActions}>
              <WaButton className="btn sm" noIcon href={waLink(productMessage(p.wa, packLabel(p)))} where={`range_${p.slug}`} label={`Get the price of ${p.name}`}>Get price</WaButton>
              <ListControl p={p} className="sm" />
            </div>
          </li>
        );
      })}
    </ul>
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
