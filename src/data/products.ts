import frame from '../../public/images/mockups/frame.json';
import packaging from '../../public/images/packaging/packaging.json';

export type Side = 'front' | 'back';
/** The groups the Home catalog filters by. */
export type Category = 'nuts' | 'raisins' | 'dates-figs' | 'mixed-nuts';
/** The alternate packaging photographs (Dec 2026 Mockup ZIP): premium jar, luxury pouch, box, flat label. */
export type PackageView = 'jar' | 'pouch' | 'label' | 'box';
export type Product = {
  /** The pack cut out of its background, and the colours of its niche (the Dec 2026 design). */
  art: string; tint: [string, string];
  slug: string; category: Category; name: string; hindi?: string; size: string; pack: 'pouch' | 'box'; blurb: string; wa: string;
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
  { slug: 'almonds', art: '/images/home/eedd6599.webp', tint: ['#C94C18', '#DD6229'], category: 'nuts', name: 'Almonds', hindi: 'Badam', size: '250 g', pack: 'pouch', wa: 'Almonds', originPhoto: '/images/origins/almonds.webp',
    blurb: 'Clean crunch with a naturally sweet, nutty finish. Plump kernels, sorted by hand.',
    origin: 'California (USA), Kashmir (Mamra), Iran' },
  { slug: 'cashew', art: '/images/home/378f5d03.webp', tint: ['#B27A17', '#C68E27'], category: 'nuts', name: 'Cashew', hindi: 'Kaju', size: '250 g', pack: 'pouch', wa: 'Cashew', originPhoto: '/images/origins/cashew.webp',
    blurb: 'Creamy and mildly sweet, with a soft, buttery bite. Whole kernels, graded for size.',
    origin: 'Goa and Konkan coast, Kerala (Kollam), Odisha' },
  { slug: 'pistachio', art: '/images/home/75a32d91.webp', tint: ['#5E7A2A', '#6F8F34'], category: 'nuts', name: 'Pistachio', hindi: 'Pista', size: '250 g', pack: 'pouch', wa: 'Pistachio', originPhoto: '/images/origins/pistachio.webp',
    blurb: 'Rich, buttery and lightly savoury, with a naturally green kernel. Picked for size and freshness.',
    origin: 'Iran, California (USA), Afghanistan' },
  { slug: 'golden-raisin', art: '/images/home/4b218eab.webp', tint: ['#A96A0C', '#BF7E18'], category: 'raisins', name: 'Golden Raisin', hindi: 'Sunehri Kishmish', size: '250 g', pack: 'pouch', wa: 'Golden Raisin', originPhoto: '/images/origins/golden-raisin.webp',
    blurb: 'Long, golden and naturally sweet, with a soft, juicy bite. Seedless and even in size.',
    origin: 'Nashik and Sangli (Maharashtra), Kandahar (Afghanistan)' },
  { slug: 'black-raisin', art: '/images/home/06618465.webp', tint: ['#5E1A2A', '#73253A'], category: 'raisins', name: 'Black Raisin', hindi: 'Kali Kishmish', size: '250 g', pack: 'pouch', wa: 'Black Raisin', originPhoto: '/images/origins/black-raisin.webp',
    blurb: 'Deep, dark and richly sweet, with a gentle tang. Seedless, plump and soft.',
    origin: 'Sangli and Nashik (Maharashtra), Vijayapura (Karnataka)' },
  { slug: 'dates', art: '/images/home/fc0e0f6c.webp', tint: ['#8E2A1C', '#A4392A'], category: 'dates-figs', name: 'Premium Dry Dates', hindi: 'Khajoor', size: '250 g', pack: 'pouch', wa: 'Premium Dry Dates', originPhoto: '/images/origins/dates.webp',
    blurb: 'Caramel-sweet and satisfying, with a soft, chewy bite. Plump dates with a natural sheen.',
    origin: 'United Arab Emirates, Iran, Saudi Arabia' },
  { slug: 'fig', art: '/images/home/974cf1fc.webp', tint: ['#4C2A55', '#5F396A'], category: 'dates-figs', name: 'Premium Fig', hindi: 'Anjeer', size: '500 g', pack: 'box', wa: 'Premium Fig', originPhoto: '/images/origins/fig.webp',
    blurb: 'Honey-sweet and chewy, with the gentle crunch of tiny seeds. Whole figs, soft and wholesome.',
    origin: 'Afghanistan, Turkey, Iran' },
  { slug: 'walnut', art: '/images/home/78a69242.webp', tint: ['#1D6055', '#27756A'], category: 'nuts', name: 'Premium Walnut', hindi: 'Akhrot', size: '500 g', pack: 'box', wa: 'Premium Walnut', originPhoto: '/images/origins/walnut.webp',
    blurb: 'Mild, buttery and gently earthy. Light golden kernels with a crisp, fresh bite.',
    origin: 'Jammu and Kashmir, Chile, California (USA)' },
  { slug: 'mixed-nuts', art: '/images/home/69251156.webp', tint: ['#B92B22', '#CC3D2E'], category: 'mixed-nuts', name: 'Mixed Nuts', size: '250 g', pack: 'pouch', wa: 'Mixed Nuts', originPhoto: '/images/origins/mixed-nuts.webp',
    blurb: 'Almonds, cashews, pistachios and raisins together: a handful of everything we do best.',
    origin: 'A blend of our almonds, cashews, pistachios and raisins, each from its own origin' },
];

export const categories: { id: Category; label: string }[] = [
  { id: 'nuts', label: 'Nuts' }, { id: 'raisins', label: 'Raisins' }, { id: 'dates-figs', label: 'Dates & figs' }, { id: 'mixed-nuts', label: 'Mixed nuts' },
];

/** A responsive photograph: the srcset over every exported width, the largest as the plain src (and full-size view). */
export type Photo = { src: string; srcSet: string; width: number; height: number };
const photo = (dir: string, name: string, widths: number[], width: number, height: number): Photo => {
  const file = (w: number) => `/images/${dir}/${name}-${w}.webp`;
  return { src: file(widths[widths.length - 1]), srcSet: widths.map(w => `${file(w)} ${w}w`).join(', '), width, height };
};
type Sized = { width: number; height: number; widths: number[] };
const pkgMain = packaging.main as Sized;
const pkgAlt = packaging.alt as Record<string, Sized>;

/** The product's main photograph (blender/packaging.py): its studio scene, warm wall, green arch and leaf shadows,
 *  with the updated print front, in the frame every pack shares. 3:2. */
export const mainPhoto = (p: Product): Photo => photo('packaging', p.slug, pkgMain.widths, pkgMain.width, pkgMain.height);

const VIEW_ORDER: PackageView[] = ['pouch', 'jar', 'box', 'label'];
export const viewLabel: Record<PackageView, string> = { pouch: 'Pouch', jar: 'Jar', box: 'Box', label: 'Label' };
/** The alternate packaging photographs a product has, in display order (Almonds: pouch, jar; Fig: box; ...). */
export const packageViews = (p: Product): PackageView[] => VIEW_ORDER.filter(v => `${p.slug}-${v}` in pkgAlt);
/** An alternate packaging photograph, as supplied (only scaled). */
export const packagePhoto = (p: Product, view: PackageView): Photo => {
  const a = pkgAlt[`${p.slug}-${view}`];
  return photo('packaging', `${p.slug}-${view}`, a.widths, a.width, a.height);
};
/** The packaging photographs shown on the product page under "The pack". The raisin labels are left out: each is the
 *  same artwork as the flat front shown just above it (images/packs/front), so it would only repeat it. */
export const galleryViews = (p: Product): PackageView[] => packageViews(p).filter(v => v !== 'label');
/** Products with both a pouch and a jar photograph: they get the Pouch / Jar switch in the Home catalog. */
export const hasJar = (p: Product) => packageViews(p).includes('jar');
/** The pack as words, for the catalog, the enquiry and alt text: "250 g pouch". The jar photographs show no weight,
 *  so the jar is never given one. */
export const packLabel = (p: Product, view?: PackageView) => view === 'jar' ? 'premium jar' : `${p.size} ${p.pack}`;
export const packageAlt = (p: Product, view: PackageView) => ({
  jar: `Real Rich ${p.name} in a premium glass jar with a gold lid`,
  pouch: `Real Rich ${p.name} ${p.size} pouch in a studio setting`,
  box: `Real Rich ${p.name} ${p.size} box`,
  label: `Real Rich ${p.name} ${p.size} pack artwork`,
})[view];

/** The shared mockup frame (blender/mockups.py): its size and the widths each image is exported at. */
export const mockupFrame = frame as { width: number; height: number; widths: number[]; flat: Record<string, number[]> };
const mockupFile = (p: Product, side: Side, w: number) => `/images/mockups/${p.slug}-${side}-${w}.webp`;
/** A mockup image, front or back, in the shared frame. The front is the product's main photograph (the same scene and
 *  frame, so Home and the product page share one file); the back is the client's back panel in that scene. */
export const mockup = (p: Product, side: Side): Photo => side === 'front' ? mainPhoto(p) : {
  src: mockupFile(p, side, mockupFrame.width),
  srcSet: mockupFrame.widths.map(w => `${mockupFile(p, side, w)} ${w}w`).join(', '),
  width: mockupFrame.width, height: mockupFrame.height,
};
/** The flat packaging (the updated print art, Nov 2026 Front and Back ZIP), front or back, as a srcset; the largest
 *  file (never upscaled past its source) is the plain src and the full-size view. */
export const flatImage = (p: Product, side: Side) => {
  const ws = mockupFrame.flat[`${p.slug}-${side}`]; const file = (w: number) => `/images/packs/${side}/${p.slug}-${w}.webp`;
  return { src: file(ws[ws.length - 1]), srcSet: ws.map(w => `${file(w)} ${w}w`).join(', '), width: ws[ws.length - 1], height: Math.round(ws[ws.length - 1] * 23 / 16) };
};
/** Whether the product's own back label is on file. Only Almonds, Cashew and Pistachio have one: the other seven backs
 *  were the almond back with the name changed (almond nutrition table and barcode), so they are not shown until the
 *  client supplies the real ones. */
export const hasBack = (p: Product) => ['almonds', 'cashew', 'pistachio'].includes(p.slug);
/** The jar cut out of its background, for the three products that have one. */
export const jarArt: Record<string, string> = { almonds: '/images/home/9d00ab5d.webp', cashew: '/images/home/73e55f73.webp', pistachio: '/images/home/06595b3a.webp' };
export const productPath = (p: Product) => `/products/${p.slug}/`;
export const packAlt = (p: Product, side: Side = 'front') =>
  `${side === 'back' ? 'Back' : 'Front'} of the Real Rich ${p.name} ${p.size} ${p.pack}`;
