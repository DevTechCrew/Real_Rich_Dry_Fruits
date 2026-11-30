import type { MetadataRoute } from 'next';
import { site } from '@/data/site';
import { products } from '@/data/products';
export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', 'about/', 'quality/', 'bulk-orders/', 'contact/', 'privacy-policy/', ...products.map(p => `products/${p.slug}/`)].map(p => ({ url: `${site.url}/${p}` }));
}
