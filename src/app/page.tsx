import type { Metadata } from 'next';
import Link from 'next/link';
import styles from './home.module.css';
import { Range, QualitySteps } from './HomeSections';
import WaButton from '@/components/WaButton';
import EnquiryForm from '@/components/EnquiryForm';
import Pic from '@/components/Pic';
import { ArrowRightIcon, InstagramIcon } from '@/components/Icons';
import { products, productPath } from '@/data/products';
import { faq } from '@/data/faq';
import { site } from '@/data/site';
import { generalMessage, waLink } from '@/lib/whatsapp';

// Home (Dec 2026 change request: a premium editorial page in place of the 3D hero and the alternating product rows).
//   1 the photographic hero: forest green, the mixed-nuts bowl on the right blended into it
//   2 Rooted in Khandwa: the espresso heritage band
//   3 Our range: filters, the numbered list and the spotlight with the Pouch / Jar switch, the 5 x 2 photo grid
//     (HomeSections.tsx, client)
//   4 Three harvests: almonds, cashew and pistachio in arched photographs, each to its product page
//   5 Our quality: the four steps (HomeSections.tsx, client)
//   6 Questions (the site's FAQ, with its structured data) beside the WhatsApp enquiry form
// Styles: home.module.css. Header, footer, the preloader and the floating buttons are the site's (layout.tsx).
export const metadata: Metadata = { alternates: { canonical: '/' } };
const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
const bySlug = (s: string) => products.find(p => p.slug === s)!;
const mixed = bySlug('mixed-nuts');
const harvests = ['almonds', 'cashew', 'pistachio'].map(bySlug);
const firstSentence = (t: string) => t.split(/(?<=\.)\s+/)[0];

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
          <Link className={styles.heroProduct} href={productPath(mixed)}>{mixed.name} · {mixed.size} <ArrowRightIcon /></Link>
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

      <section className={styles.harvests} aria-labelledby="harvest-title">
        <div className={`wrap ${styles.harvestWrap}`}>
          <h2 id="harvest-title" className={styles.sectionTitle}>Three harvests</h2>
          <ul className={styles.harvestGrid}>
            {harvests.map(p => (
              <li key={p.slug}>
                <Link className={styles.harvest} href={productPath(p)}>
                  <Pic className={styles.arch} src={p.originPhoto!} width={960} height={640} alt="" loading="lazy" decoding="async" />
                  <h3>{p.name}</h3>
                  <p>{firstSentence(p.blurb)}</p>
                </Link>
              </li>
            ))}
          </ul>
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
