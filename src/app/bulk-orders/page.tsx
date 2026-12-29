import type { Metadata } from 'next';
import HomeDesign from '@/components/design/HomeDesign';
import EnquiryForm from '@/components/EnquiryForm';
import { Band } from '@/components/kit';
import { products } from '@/data/products';
export const metadata: Metadata = { title: 'Bulk Orders', alternates: { canonical: '/bulk-orders/' }, description: 'Buying dry fruits in bulk in Khandwa and Madhya Pradesh? Enquire with Real Rich for retailers, shops, offices, caterers and events.' };
export default function Bulk() {
  return (<>
    {/* the design's bulk section: choose a quantity, watch the truck load */}
    <HomeDesign only="bulk" h1 />
    <Band title="Send an enquiry" text="Tell us what you need. We reply on WhatsApp with today’s price." id="enquiry" awning next="earth">
      <div className="k-card k-narrow"><EnquiryForm kind="bulk" /></div>
    </Band>
    <Band tone="earth" title="Who it is for" text="Retailers, shops, offices, caterers and events.">
      <p className="k-sub">{products.map(p => p.name).join(', ')} in bulk quantities. Pricing on request.</p>
    </Band>
  </>);
}
