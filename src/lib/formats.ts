// AVIF where the browser can show it, WebP otherwise (Dec 2026). scripts/avif.py writes an AVIF copy next to a WebP
// only when it is smaller and just as sharp on the image's edges; src/data/avif.json lists which ones have one.
import avif from '@/data/avif.json';

const HAVE = new Set<string>(avif as string[]);
/** The AVIF sibling of a WebP path, if there is one. */
export const avifOf = (webp: string) => (HAVE.has(webp) ? webp.replace(/\.webp$/, '.avif') : null);

let supported: Promise<boolean> | null = null;
/** Whether this browser decodes AVIF (checked once on a 1 x 1 image). */
export function avifSupported(): Promise<boolean> {
  if (supported) return supported;
  if (typeof window === 'undefined' || typeof createImageBitmap !== 'function') return (supported = Promise.resolve(false));
  const px = 'AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAGQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAIW1kYXQSAAoFGAAGBCAyDhgACiiihAAAngWai7hA';   // 1 x 1 AVIF made with Pillow
  const bytes = Uint8Array.from(atob(px), c => c.charCodeAt(0));
  return (supported = createImageBitmap(new Blob([bytes], { type: 'image/avif' })).then(b => { b.close?.(); return true; }, () => false));
}

/** The best file for a texture: its AVIF where both it and the browser have one, else the WebP. */
export async function bestOf(webp: string) {
  const a = avifOf(webp);
  return a && (await avifSupported()) ? a : webp;
}
