import Link from 'next/link';
import { Product, productPath } from '@/data/products';
import { productMessage, waLink } from '@/lib/whatsapp';
import WaButton from './WaButton';
import PackStage from './PackStage';
// One product per row in "Our range" on Home. On wide screens the pack switches sides from row to row. The pack is the
// real 3D package (components/PackStage.tsx): front by default, a click, tap or Enter / Space turns it to its back.
// The name opens its product page; the "View product" button is hidden for now (Dec 2026 change request).
export default function ProductRow({ p, index = 0 }: { p: Product; index?: number }) {
  return (
    <article className="prod">
      <div className="prod-media">
        <PackStage p={p} />
        <span className="image-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <div>
        <h3><Link className="link" href={productPath(p)}>{p.name}</Link> {p.hindi && <span className="hi">/ {p.hindi}</span>}</h3>
        <span className="size">{p.size}</span>
        <p className="muted">{p.blurb}</p>
        <div className="prod-actions">
          <WaButton href={waLink(productMessage(p.wa, p.size))} where={`card_${p.slug}`}>Message for price</WaButton>
        </div>
      </div>
    </article>
  );
}
