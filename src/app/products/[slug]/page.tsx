import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Band, Shelf } from '@/components/kit';
import ProductView from '@/components/ProductView';
import PackGallery from '@/components/PackGallery';
import { products, flatImage, productPath, packAlt, galleryViews, packagePhoto, packageAlt, viewLabel, packLabel, hasJar, hasBack } from '@/data/products';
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
  const sides = hasBack(p) ? ['front', 'back'] as const : ['front'] as const;
  return (<>
    <section className="k-hero k-pdp k-next-cream" style={{ textAlign: 'left' }}>
      <div className="k-wrap">
        <nav className="k-crumbs" aria-label="Breadcrumb"><Link href="/#range">Our range</Link> <span aria-hidden="true">/</span> {p.name}</nav>
        <ProductView p={p}>
          <h1 style={{ textAlign: 'left', fontSize: 'clamp(48px,5.6vw,84px)' }}>{p.name}</h1>
          {p.hindi && <p className="k-hindi">{p.hindi}</p>}
          <p className="k-lead">{p.blurb}</p>
          <dl className="k-card k-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </ProductView>
      </div>
    </section>
    <Band title="The pack" awning next="green">
      <div className="k-flats">
        {sides.map(side => { const f = flatImage(p, side); return (
          <a key={side} className="pdp-flat" href={f.src} target="_blank" rel="noopener" aria-label={`${packAlt(p, side)}, full size`}>
            <Pic src={f.src} srcSet={f.srcSet} sizes="(min-width: 600px) 250px, 44vw" width={f.width} height={f.height} alt={packAlt(p, side)} loading="lazy" decoding="async" />
            <span>{side === 'front' ? 'Front' : 'Back'}</span>
          </a>); })}
      </div>
      {galleryViews(p).length > 0 && <div className="k-narrow"><PackGallery items={galleryViews(p).map(v => ({ key: v, label: viewLabel[v], alt: packageAlt(p, v), photo: packagePhoto(p, v) }))} /></div>}
    </Band>
    <Band tone="green" title="More from our range">
      <Shelf items={products.filter(o => o.slug !== p.slug)} />
    </Band>
  </>);
}
