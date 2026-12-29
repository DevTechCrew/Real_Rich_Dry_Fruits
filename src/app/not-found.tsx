import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero, Band, Shelf } from '@/components/kit';
import { products } from '@/data/products';
export const metadata: Metadata = { title: 'Page not found', description: 'This page is not here. Browse the Real Rich range of premium dry fruits from Khandwa.', robots: { index: false } };
export default function NotFound() {
  return (<>
    <PageHero title="Page not found" text="The page you are looking for is not here.">
      <Link className="btn" href="/">Back to home</Link><Link className="btn ghost" href="/#range">See our range</Link>
    </PageHero>
    <Band title="Try one of these"><Shelf items={products.slice(0, 4)} /></Band>
  </>);
}
