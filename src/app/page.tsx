import type { Metadata } from 'next';
import HomeDesign from '@/components/design/HomeDesign';
import { faq } from '@/data/faq';

// Home is the client's Dec 2026 design (components/design): hero with three packs in Mughal niches, Rooted in Khandwa,
// Our range on shelves with the list scale, gift jars, the bulk-order truck, Our quality, questions and enquiry.
export const metadata: Metadata = { alternates: { canonical: '/' } };
const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };

export default function Home() {
  return (<>
    <HomeDesign />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
  </>);
}
