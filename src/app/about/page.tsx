import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero, Band, Niche } from '@/components/kit';
export const metadata: Metadata = { title: 'About Us', alternates: { canonical: '/about/' }, description: 'Real Rich is a new premium dry fruit brand from Khandwa, Madhya Pradesh, building a retail chain across the state.' };
const values = [
  { t: 'Quality first', d: 'Only premium grade makes it into a Real Rich pack.', icon: 'star', tint: ['#B92B22', '#CC3D2E'] },
  { t: 'Honest sourcing', d: 'We buy from where the dry fruits grow and say so plainly.', icon: 'leaf', tint: ['#1D6055', '#27756A'] },
  { t: 'No shortcuts', d: 'No polish, no added colour, no old stock.', icon: 'shield', tint: ['#B27A17', '#C68E27'] },
] as const;
export default function About() {
  return (<>
    <PageHero title="Our story" text="A new brand from Khandwa, started to bring truly premium dry fruits to Indian homes and businesses."
      art={<div style={{ maxWidth: 320, margin: '34px auto -96px' }}><Niche tint={['#B92B22', '#CC3D2E']}><img className="k-medal" src="/logo-mark.png" alt="" width={274} height={241} /></Niche></div>} />
    <Band next="green">
      <div className="k-grid k-two">
        <div className="k-card k-center"><h2 style={{ textAlign: 'center' }}>The name</h2><p>Real Rich means rich in quality, not in show. We keep the packs simple and the dry fruits exceptional.</p></div>
        <div className="k-card k-center"><h2 style={{ textAlign: 'center' }}>Our vision</h2><p>We are building a retail chain across Madhya Pradesh, starting from our home town of Khandwa.</p></div>
      </div>
    </Band>
    <Band tone="green" title="What we stand for" next="cream">
      <ul className="k-niches">{values.map(v => (
        <li key={v.t}>
          <Niche tint={[...v.tint]}><img className="k-medal" src={`/images/studio/icons/${v.icon}.webp`} alt="" width={160} height={148} loading="lazy" /></Niche>
          <div className="k-card"><h3>{v.t}</h3><p>{v.d}</p></div>
        </li>
      ))}</ul>
      <div className="k-actions"><Link className="btn" href="/#range">See our range</Link></div>
    </Band>
    {/* Optional: add a shop or warehouse photo block here once the client sends one */}
  </>);
}
