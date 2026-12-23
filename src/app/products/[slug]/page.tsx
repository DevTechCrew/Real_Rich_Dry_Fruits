import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Section from '@/components/Section';
import WaButton from '@/components/WaButton';
import PackMockup from '@/components/PackMockup';
import PackGallery from '@/components/PackGallery';
import { products, mainPhoto, flatImage, productPath, packAlt, galleryViews, packagePhoto, packageAlt, viewLabel, packLabel, hasJar } from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';
import { site } from '@/data/site';
import Pic from '@/components/Pic';

// One page per product (Nov 2026 change request), built statically for every product in data/products.ts: the pack in
// its studio scene, front and back (hover, or the Front / Back switch), the flat packaging front and back, the other
// packaging photographs (Dec 2026: jar, luxury pouch, box or label, each opening full size) and the details printed on
// the pack. The catalog on Home links here; the pages link to each other below, by their main photographs.
export const dynamicParams = false;
export const generateStaticParams = () => products.map(p => ({ slug: p.slug }));
const find = (slug: string) => products.find(p => p.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = find((await params).slug);
  if (!p) return {};
  const title = `${p.name}${p.hindi ? ` (${p.hindi})` : ''} ${p.size}`;
  return {
    title, description: `Real Rich ${title}. ${p.blurb}`, alternates: { canonical: productPath(p) },
    openGraph: { title: `Real Rich ${p.name} ${p.size}`, description: p.blurb, url: productPath(p), siteName: site.name, locale: 'en_IN', type: 'website',
      // a JPEG: every link preview (WhatsApp included) reads it, which is not true of WebP (blender/packaging.py og)
      images: [{ url: `/images/og/${p.slug}.jpg`, width: 1200, height: 800, alt: packAlt(p) }] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = find((await params).slug);
  if (!p) notFound();
  const facts: [string, string][] = [
    ['Pack', hasJar(p) ? `${packLabel(p)}, or a premium jar` : packLabel(p)],
    ['Best before', 'Six months'],
    ['Storage', 'Store in a cool, dry place. Once opened, keep in an airtight container.'],
    ...(p.origin ? [['Sourced from', p.origin] as [string, string]] : []),
  ];
  return (<>
    <Section>
      <nav className="crumbs" aria-label="Breadcrumb"><Link className="link" href="/#range">Our range</Link> <span aria-hidden="true">/</span> {p.name}</nav>
      <div className="pdp">
        <div className="pdp-media">
          <PackMockup key={p.slug} p={p} eager sizes="(min-width: 1200px) 640px, (min-width: 880px) 52vw, calc(100vw - 32px)" />
          <h2 className="pdp-pack-title">The pack</h2>
          <div className="pdp-flats">
            {(['front', 'back'] as const).map(side => { const f = flatImage(p, side); return (
              <a key={side} className="pdp-flat" href={f.src} target="_blank" rel="noopener" aria-label={`${packAlt(p, side)}, full size`}>
                <Pic src={f.src} srcSet={f.srcSet} sizes="(min-width: 1200px) 300px, (min-width: 880px) 25vw, calc(50vw - 24px)" width={f.width} height={f.height} alt={packAlt(p, side)} loading="lazy" decoding="async" />
                <span>{side === 'front' ? 'Front' : 'Back'}</span>
              </a>); })}
          </div>
          {galleryViews(p).length > 0 && <PackGallery items={galleryViews(p).map(v => ({ key: v, label: viewLabel[v], alt: packageAlt(p, v), photo: packagePhoto(p, v) }))} />}
        </div>
        <div className="pdp-info">
          <h1>{p.name}</h1>
          {p.hindi && <p className="pdp-hi">{p.hindi}</p>}
          <span className="size">{p.size}</span>
          <hr className="rule" />
          <p className="lead">{p.blurb}</p>
          <dl className="pdp-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="actions">
            <WaButton className="btn big" href={waLink(productMessage(p.wa, packLabel(p)))} where={`product_${p.slug}`}>Message for price</WaButton>
            <Link className="btn ghost" href="/bulk-orders/">Bulk orders</Link>
          </div>
        </div>
      </div>
    </Section>
    <Section tone="alt">
      <h2>More from our range</h2>
      <div className="more-range">
        {products.filter(o => o.slug !== p.slug).map(o => { const m = mainPhoto(o); return (
          <Link key={o.slug} className="more-card" href={productPath(o)}>
            <Pic className="more-img" src={m.src} srcSet={m.srcSet} sizes="(min-width: 880px) 340px, (min-width: 600px) 30vw, 62vw" width={m.width} height={m.height} alt={packAlt(o)} loading="lazy" decoding="async" />
            <span>{o.name}</span><small>{o.size}</small>
          </Link>); })}
      </div>
    </Section>
  </>);
}
