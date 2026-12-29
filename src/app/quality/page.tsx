import type { Metadata } from 'next';
import Link from 'next/link';
import HomeDesign from '@/components/design/HomeDesign';
import { Band, Niche } from '@/components/kit';
import { products } from '@/data/products';
import { site } from '@/data/site';
export const metadata: Metadata = { title: 'Quality and Sourcing', alternates: { canonical: '/quality/' }, description: 'Hand-picked and sourced directly from where they grow. Learn how Real Rich selects its dry fruits.' };
export default function Quality() {
  return (<>
    {/* the design's quality section: the licence plate and the four stalls, sourcing to packing */}
    <HomeDesign only="quality" h1 />
    <Band title="Where our dry fruits come from" next="green" awning>
      {!site.originsConfirmed && <p className="k-sub">Draft for client confirmation.</p>}
      <ul className="k-niches">{products.filter(p => p.origin && p.originPhoto).map(p => (
        <li key={p.slug}>
          <Niche tint={p.tint}><img className="k-round" src={p.originPhoto} alt={`${p.name} in a wooden bowl`} width={960} height={640} loading="lazy" /></Niche>
          <div className="k-card"><h3>{p.name}</h3><p>{p.origin}</p></div>
        </li>
      ))}</ul>
    </Band>
    <Band tone="green" title="See what we pick" text="Eight packs of nuts, raisins, dates and figs.">
      <div className="k-actions"><Link className="btn" href="/#range">Explore the range</Link></div>
    </Band>
  </>);
}
