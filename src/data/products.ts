import frame from '../../public/images/mockups/frame.json';

export type Side = 'front' | 'back';
export type Product = {
  slug: string; name: string; hindi?: string; size: string; pack: 'pouch' | 'box'; blurb: string; wa: string;
  origin?: string; originPhoto?: string;
};
// Every pack is shown in the client's studio mockup (Nov 2026 Mockup ZIP), front and back, all in one shared frame so
// boxes and pouches stand at the same scale and place (blender/mockups.py -> /public/images/mockups). The backs are
// the client's back panels (blender/back_art.py): Almond, Cashew and Pistachio their own, every other product the almond
// back with only its name (and, for Fig and Walnut, the 500 g weight) changed, as the change request asks.
// originPhoto/origin: the origin cards on Quality (/public/images/origins). The first four were confirmed by the client
// (Oct 2026); the other six (Dec 2026) are the main sources found in Indian trade and agricultural data (ICAR, APEDA,
// trade statistics): confirm them with the client.
// Copy is draft.
export const products: Product[] = [
  { slug: 'almonds', name: 'Almonds', hindi: 'Badam', size: '250 g', pack: 'pouch', wa: 'Almonds', originPhoto: '/images/origins/almonds.webp',
    blurb: 'Clean crunch with a naturally sweet, nutty finish. Plump kernels, sorted by hand.',
    origin: 'California (USA), Kashmir (Mamra), Iran' },
  { slug: 'cashew', name: 'Cashew', hindi: 'Kaju', size: '250 g', pack: 'pouch', wa: 'Cashew', originPhoto: '/images/origins/cashew.webp',
    blurb: 'Creamy and mildly sweet, with a soft, buttery bite. Whole kernels, graded for size.',
    origin: 'Goa and Konkan coast, Kerala (Kollam), Odisha' },
  { slug: 'pistachio', name: 'Pistachio', hindi: 'Pista', size: '250 g', pack: 'pouch', wa: 'Pistachio', originPhoto: '/images/origins/pistachio.webp',
    blurb: 'Rich, buttery and lightly savoury, with a naturally green kernel. Picked for size and freshness.',
    origin: 'Iran, California (USA), Afghanistan' },
  { slug: 'raisins', name: 'Raisins', hindi: 'Kishmish', size: '250 g', pack: 'pouch', wa: 'Raisins', originPhoto: '/images/origins/raisins.webp',
    blurb: 'Soft, juicy and honey-sweet. Even in size and never sticky or hard.',
    origin: 'Nashik and Sangli (Maharashtra), Afghanistan' },
  { slug: 'golden-raisin', name: 'Golden Raisin', hindi: 'Sunehri Kishmish', size: '250 g', pack: 'pouch', wa: 'Golden Raisin', originPhoto: '/images/origins/golden-raisin.webp',
    blurb: 'Long, golden and naturally sweet, with a soft, juicy bite. Seedless and even in size.',
    origin: 'Nashik and Sangli (Maharashtra), Kandahar (Afghanistan)' },
  { slug: 'black-raisin', name: 'Black Raisin', hindi: 'Kali Kishmish', size: '250 g', pack: 'pouch', wa: 'Black Raisin', originPhoto: '/images/origins/black-raisin.webp',
    blurb: 'Deep, dark and richly sweet, with a gentle tang. Seedless, plump and soft.',
    origin: 'Sangli and Nashik (Maharashtra), Vijayapura (Karnataka)' },
  { slug: 'dates', name: 'Premium Dry Dates', hindi: 'Khajoor', size: '250 g', pack: 'pouch', wa: 'Premium Dry Dates', originPhoto: '/images/origins/dates.webp',
    blurb: 'Caramel-sweet and satisfying, with a soft, chewy bite. Plump dates with a natural sheen.',
    origin: 'United Arab Emirates, Iran, Saudi Arabia' },
  { slug: 'fig', name: 'Premium Fig', hindi: 'Anjeer', size: '500 g', pack: 'box', wa: 'Premium Fig', originPhoto: '/images/origins/fig.webp',
    blurb: 'Honey-sweet and chewy, with the gentle crunch of tiny seeds. Whole figs, soft and wholesome.',
    origin: 'Afghanistan, Turkey, Iran' },
  { slug: 'walnut', name: 'Premium Walnut', hindi: 'Akhrot', size: '500 g', pack: 'box', wa: 'Premium Walnut', originPhoto: '/images/origins/walnut.webp',
    blurb: 'Mild, buttery and gently earthy. Light golden kernels with a crisp, fresh bite.',
    origin: 'Jammu and Kashmir, Chile, California (USA)' },
  { slug: 'mixed-nuts', name: 'Mixed Nuts', size: '250 g', pack: 'pouch', wa: 'Mixed Nuts', originPhoto: '/images/origins/mixed-nuts.webp',
    blurb: 'Almonds, cashews, pistachios and raisins together: a handful of everything we do best.',
    origin: 'A blend of our almonds, cashews, pistachios and raisins, each from its own origin' },
];

/** The shared mockup frame (blender/mockups.py): its size and the widths each image is exported at. */
export const mockupFrame = frame as { width: number; height: number; widths: number[]; flat: Record<string, number[]> };
const mockupFile = (p: Product, side: Side, w: number) => `/images/mockups/${p.slug}-${side}-${w}.webp`;
/** A mockup image: the srcset over every exported width, and the largest as the plain src. */
export const mockup = (p: Product, side: Side) => ({
  src: mockupFile(p, side, mockupFrame.width),
  srcSet: mockupFrame.widths.map(w => `${mockupFile(p, side, w)} ${w}w`).join(', '),
  width: mockupFrame.width, height: mockupFrame.height,
});
/** The flat packaging (the updated print art, Nov 2026 Front and Back ZIP), front or back, as a srcset; the largest
 *  file (never upscaled past its source) is the plain src and the full-size view. */
export const flatImage = (p: Product, side: Side) => {
  const ws = mockupFrame.flat[`${p.slug}-${side}`]; const file = (w: number) => `/images/packs/${side}/${p.slug}-${w}.webp`;
  return { src: file(ws[ws.length - 1]), srcSet: ws.map(w => `${file(w)} ${w}w`).join(', '), width: ws[ws.length - 1], height: Math.round(ws[ws.length - 1] * 23 / 16) };
};
export const productPath = (p: Product) => `/products/${p.slug}/`;
export const packAlt = (p: Product, side: Side = 'front') =>
  `${side === 'back' ? 'Back' : 'Front'} of the Real Rich ${p.name} ${p.size} ${p.pack}`;
