import type { Metadata } from 'next';
import Link from 'next/link';
import styles from './home.module.css';
import { Range, QualitySteps } from './HomeSections';
import WaButton from '@/components/WaButton';
import EnquiryForm from '@/components/EnquiryForm';
import Pic from '@/components/Pic';
import { ArrowRightIcon, InstagramIcon } from '@/components/Icons';
import { products, productPath, packagePhoto, packageAlt } from '@/data/products';
import { faq } from '@/data/faq';
import { site } from '@/data/site';
import { generalMessage, waLink } from '@/lib/whatsapp';

// Home.
//   1 hero: forest green, the mixed-nuts bowl on the right with three packs standing in front of it
//   2 Rooted in Khandwa
//   3 Our range: every product once, in a grid with category filters (HomeSections.tsx)
//   4 For gifting: the three premium jars
//   5 Buying in bulk
//   6 Our quality: four steps (HomeSections.tsx)
//   7 Questions beside the WhatsApp enquiry form
// Styles: home.module.css. Header, footer, the enquiry list bar and the floating buttons are the site's (layout.tsx).
export const metadata: Metadata = { alternates: { canonical: '/' } };
const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
const bySlug = (s: string) => products.find(p => p.slug === s)!;
const jars = ['almonds', 'cashew', 'pistachio'].map(bySlug);
const heroPacks = ['cashew', 'mixed-nuts', 'almonds'];

export default function Home() {
  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={`wrap ${styles.heroWrap}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Khandwa, India</p>
            <h1 id="hero-title" className={styles.heroTitle}>Hand-picked<br /> nuts <em>&amp; dry fruits</em></h1>
            <p className={styles.heroText}>From buttery cashews to golden raisins, each batch is sorted by hand and sealed fresh.</p>
            <div className={styles.heroActions}>
              <a className={styles.ctaGold} href="#range">Explore the range <ArrowRightIcon /></a>
              <WaButton className={styles.ctaWa} href={waLink(generalMessage)} where="hero">Enquire on WhatsApp</WaButton>
            </div>
          </div>
        </div>
        <div className={styles.heroPhoto}>
          <Pic src="/images/hero/mixed-nuts-1536.webp" srcSet="/images/hero/mixed-nuts-960.webp 960w, /images/hero/mixed-nuts-1536.webp 1536w"
            sizes="(min-width: 800px) 67vw, 100vw" width={1536} height={1024} fetchPriority="high" decoding="async"
            alt="A wooden bowl of almonds, cashews, pistachios and golden raisins on linen" />
          <div className={styles.heroPacks}>
            {heroPacks.map(slug => (
              <Link key={slug} href={productPath(bySlug(slug))}>
                <Pic src={`/images/hero/pack-${slug}.webp`} width={524} height={760} decoding="async" alt={`Real Rich ${bySlug(slug).name} pack`} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.heritage} aria-labelledby="heritage-title">
        <div className={`wrap ${styles.heritageGrid}`}>
          <h2 id="heritage-title">Rooted in Khandwa</h2>
          <div>
            <p>We source dry fruits where they grow, sort each batch by hand and seal every pack to keep its flavour and crunch.</p>
            <Link className={styles.goldLink} href="/about/">Our story <ArrowRightIcon /></Link>
          </div>
        </div>
      </section>

      <section id="range" className={styles.range} aria-labelledby="range-title">
        <div className="wrap"><Range /></div>
      </section>

      <section className={styles.gifting} aria-labelledby="gift-title">
        <div className="wrap">
          <h2 id="gift-title" className={styles.sectionTitle}>For gifting</h2>
          <p className={styles.giftText}>Almonds, Cashew and Pistachio also come in premium glass jars. Message us for sizes and price.</p>
          <ul className={styles.giftGrid}>
            {jars.map(p => { const j = packagePhoto(p, 'jar'); return (
              <li key={p.slug}>
                <Link href={`${productPath(p)}#jar`} className={styles.giftCard}>
                  <Pic src={j.src} srcSet={j.srcSet} sizes="(min-width: 800px) 33vw, 100vw" width={j.width} height={j.height} alt={packageAlt(p, 'jar')} loading="lazy" decoding="async" />
                  <span>{p.name} jar <ArrowRightIcon /></span>
                </Link>
              </li>
            ); })}
          </ul>
        </div>
      </section>

      <section className={styles.bulk} aria-labelledby="bulk-title">
        <div className={`wrap ${styles.bulkGrid}`}>
          <div>
            <h2 id="bulk-title" className={styles.sectionTitle}>Buying in bulk?</h2>
            <p>Retailers, shops, offices, caterers and events. Talk to us directly.</p>
            <div className={styles.bulkActions}>
              <Link className="btn" href="/bulk-orders/">Send a bulk enquiry</Link>
              <a className="btn ghost" href={`tel:+91${site.phone}`}>Call {site.phone}</a>
            </div>
          </div>
          <Pic src="/images/studio/crate.webp" srcSet="/images/studio/crate-800.webp 800w, /images/studio/crate-1200.webp 1200w, /images/studio/crate.webp 1600w" sizes="(min-width: 800px) 560px, calc(100vw - 40px)" alt="Real Rich packs in a wooden crate" width={1600} height={1017} loading="lazy" decoding="async" />
        </div>
      </section>

      <section id="quality" className={styles.quality} aria-labelledby="quality-title">
        <div className="wrap"><QualitySteps /></div>
      </section>

      {/* The FAQ lives here (there is no /faq page) */}
      <section id="faq" className={styles.faq} aria-label="Questions and enquiries">
        <div className={`wrap ${styles.faqGrid}`}>
          <div>
            <h2 className={styles.sectionTitle}>Questions</h2>
            <div className={styles.faqList}>{faq.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
          </div>
          <div className={styles.enquiry}>
            <h2 className={styles.sectionTitle}>Enquire on WhatsApp</h2>
            <p className={styles.enquiryText}>Tell us what you need and we will reply on WhatsApp with today&apos;s price.</p>
            <EnquiryForm kind="contact" />
            <a className={styles.ig} href={site.instagram} target="_blank" rel="noopener noreferrer"><InstagramIcon />{site.instagramHandle}</a>
          </div>
        </div>
      </section>
    </div>
  );
}
