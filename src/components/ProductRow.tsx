import Link from 'next/link';
import { Product, productPath } from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';
import WaButton from './WaButton';
import PackMockup from './PackMockup';
// One product per row in "Our range" on Home. On wide screens the mockup switches sides from row to row. The pack shows
// its front; hover (or the Front / Back switch) reveals its back. The image, the name and "View product" open its page.
export default function ProductRow({ p, index = 0 }: { p: Product; index?: number }) {
  return (
    <article className="prod">
      <div className="prod-media">
        <PackMockup p={p} href={productPath(p)} sizes="(min-width: 1200px) 560px, (min-width: 880px) 46vw, (min-width: 600px) 520px, calc(100vw - 32px)" />
        <span className="image-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <div>
        <h3><Link className="link" href={productPath(p)}>{p.name}</Link> {p.hindi && <span className="hi">/ {p.hindi}</span>}</h3>
        <span className="size">{p.size}</span>
        <p className="muted">{p.blurb}</p>
        <div className="prod-actions">
          <WaButton href={waLink(productMessage(p.wa, p.size))} where={`card_${p.slug}`}>Message for price</WaButton>
          <Link className="btn ghost" href={productPath(p)}>View product</Link>
        </div>
      </div>
    </article>
  );
}
