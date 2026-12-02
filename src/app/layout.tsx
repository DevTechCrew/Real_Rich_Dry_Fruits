import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Cormorant_Garamond, Inter } from 'next/font/google';
import './globals.css';
import './intro.css';
import Intro from '@/components/Intro';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import ScrollReveal from '@/components/ScrollReveal';
import Interactions from '@/components/Interactions';
import Preload from '@/components/Preload';
import { site, noindex } from '@/data/site';

const desc = 'Hand-picked, premium dry fruits from Khandwa, Madhya Pradesh: almonds, cashews, pistachios, raisins, dates, figs, walnuts and mixed nuts. Message for price.';
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Premium Dry Fruits in Khandwa | Real Rich Dry Fruits', template: '%s | Real Rich Dry Fruits' },
  description: desc,
  icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' }, { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' }], apple: '/apple-touch-icon.png' },
  robots: noindex ? { index: false, follow: false } : undefined,
  openGraph: { title: 'Real Rich Dry Fruits', description: desc, url: site.url, siteName: site.name, locale: 'en_IN', type: 'website', images: [{ url: '/og-image.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#F7F2E8' };

const schema = {
  '@context': 'https://schema.org', '@type': 'LocalBusiness', name: site.name, url: site.url,
  telephone: `+91${site.phone}`, email: site.email, image: `${site.url}/og-image.png`, logo: `${site.url}/logo.png`, sameAs: [site.instagram],
  address: { '@type': 'PostalAddress', streetAddress: '241, Ward No. 38, Gali No. 5, Sindhi Colony', addressLocality: 'Khandwa', addressRegion: 'Madhya Pradesh', addressCountry: 'IN' },
  ...(site.hours ? { openingHours: site.hours } : {}),
};
const ga = process.env.NEXT_PUBLIC_GA_ID;
// Fonts are self-hosted by next/font (downloaded at build time, served from this site with the rest, preloaded, with a
// size-matched fallback so nothing shifts as they arrive): no requests to Google, no render-blocking stylesheet.
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], display: 'swap', variable: '--font-serif' });
const sans = Inter({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--font-sans' });
// Runs before the first paint: the preloader plays on every full page load, reloads included (moving between pages
// inside the site is not a reload, so it does not replay), and never for reduced motion.
const boot = "(function(d){d.classList.add('js');try{if(matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('no-intro');return}d.classList.add('intro-on','intro-hold')}catch(e){d.classList.add('no-intro')}})(document.documentElement)";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      </head>
      <body>
        <Intro />
        <Header />
        <main>{children}</main>
        <Footer />
        <WhatsAppFloat />
        <ScrollReveal />
        <Interactions />
        <Preload />
        {ga && (<>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script>
        </>)}
      </body>
    </html>
  );
}
