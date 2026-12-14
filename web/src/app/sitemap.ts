import type { MetadataRoute } from 'next';
import { getSitemapEntries, SMART_COLLECTIONS } from '@/lib/data';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, collections, pages } = await getSitemapEntries();
  return [
    { url: `${SITE}/`, changeFrequency: 'daily', priority: 1 },
    ...Object.keys(SMART_COLLECTIONS).map((s) => ({ url: `${SITE}/collections/${s}`, changeFrequency: 'daily' as const, priority: 0.8 })),
    ...collections.map((c) => ({ url: `${SITE}/collections/${c.slug}`, lastModified: c.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${SITE}/products/${p.slug}`, lastModified: p.updatedAt, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...pages.map((p) => ({ url: `${SITE}/pages/${p.slug}`, lastModified: p.updatedAt, changeFrequency: 'monthly' as const, priority: 0.4 })),
  ];
}
