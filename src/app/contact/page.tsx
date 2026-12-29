import type { Metadata } from 'next';
import WaButton from '@/components/WaButton';
import HomeDesign from '@/components/design/HomeDesign';
import { PageHero, Band } from '@/components/kit';
import { InstagramIcon, MailIcon, PhoneIcon, PinIcon } from '@/components/Icons';
import { site } from '@/data/site';
import { generalMessage, waLink } from '@/lib/whatsapp';
export const metadata: Metadata = { title: 'Contact', alternates: { canonical: '/contact/' }, description: 'Contact Real Rich Dry Fruits in Khandwa, Madhya Pradesh. Call, email or message on WhatsApp.' };
export default function Contact() {
  return (<>
    <PageHero title="Contact" text="Call, email or message us. We are in Khandwa, Madhya Pradesh." />
    <Band>
      <div className="k-grid k-two" style={{ marginTop: 0 }}>
        <address className="k-card">
          <h2>Visit or write</h2>
          <p className="ic-row"><PinIcon /><span>{site.address}</span></p>
          <p className="ic-row"><PhoneIcon /><a href={`tel:+91${site.phone}`}>{site.phone}</a></p>
          <p className="ic-row"><MailIcon /><a href={`mailto:${site.email}`}>{site.email}</a></p>
          <p className="ic-row"><InstagramIcon /><a href={site.instagram} target="_blank" rel="noopener noreferrer">{site.instagramHandle}</a></p>
          {site.hours && <p>{site.hours}</p>}
          <div className="actions">
            <WaButton href={waLink(generalMessage)} where="contact">Enquire on WhatsApp</WaButton>
            <a className="btn ghost" href={`tel:+91${site.phone}`}><PhoneIcon /> Call us</a>
          </div>
        </address>
        <div className="k-map">
          <iframe title="Real Rich Dry Fruits location in Khandwa" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${encodeURIComponent(site.address)}&output=embed`} />
        </div>
      </div>
    </Band>
    {/* the design's questions and WhatsApp enquiry */}
    <HomeDesign only="faq" />
  </>);
}
