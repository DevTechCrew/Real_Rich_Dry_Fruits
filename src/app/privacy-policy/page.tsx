import type { Metadata } from 'next';
import { PageHero, Band } from '@/components/kit';
import { site } from '@/data/site';
export const metadata: Metadata = { title: 'Privacy Policy', alternates: { canonical: '/privacy-policy/' }, description: 'How Real Rich Dry Fruits handles the details you share through our enquiry forms.' };
export default function Privacy() {
  return (<>
    <PageHero title="Privacy Policy" text="Last updated: December 2026" />
    <Band>
      <div className="k-card k-narrow k-prose" style={{ marginTop: 0 }}>
        <h3>What we collect</h3>
        <p>When you send an enquiry we collect the name, city, phone number, business name, products, quantity and message you enter.</p>
        <h3>How we use it</h3>
        <p>We use these details only to reply to your enquiry. We do not sell your details. When you press Send enquiry, they open in WhatsApp and reach us only when you send that message.</p>
        <h3>Your list</h3>
        <p>The packs you add to your list are kept in your own browser so they are still there when you return. They reach us only if you send them on WhatsApp.</p>
        <h3>Analytics</h3>
        <p>We use Google Analytics to count visits and WhatsApp or form clicks. It does not tell us who you are.</p>
        <h3>Your choices</h3>
        <p>To ask us to delete your details, write to <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
      </div>
    </Band>
  </>);
}
