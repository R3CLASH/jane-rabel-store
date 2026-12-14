import { cacheLife, cacheTag } from 'next/cache';
import { strapiGet } from './strapi';
import type { Global, Homepage, Navigation, Page, Product, ProductSection, Taxon, Testimonial } from './types';

/**
 * All catalogue reads are cached ('use cache') and tagged 'strapi'.
 * Strapi's webhook hits /api/revalidate to refresh them the moment content changes;
 * otherwise they refresh in the background every minute.
 */
const media = { fields: ['url', 'alternativeText', 'width', 'height', 'mime', 'formats'] };
const cardPopulate = { images: media, variants: true };

export const PAGE_SIZE = 24;

export async function getGlobal(): Promise<Global | null> {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'global');
  const res = await strapiGet<{ data: Global }>('/global', {
    populate: { logo: media, announcements: true, socialLinks: true, serviceFeatures: true, storeVisitImage: media, defaultSeo: { populate: { shareImage: media } } },
  });
  return res?.data ?? null;
}

export async function getNavigation(): Promise<Navigation> {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'navigation');
  const res = await strapiGet<{ data: Navigation }>('/navigation', {
    populate: { mainMenu: { populate: { links: true, features: { populate: { image: media } } } }, footerLinks: true },
  });
  return res?.data ?? { mainMenu: [], footerLinks: [] };
}

export async function getHomepage(): Promise<Homepage | null> {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'homepage');
  const section = { populate: { collection: { fields: ['slug', 'name'] }, category: { fields: ['slug', 'name'] } } };
  const res = await strapiGet<{ data: Homepage }>('/homepage', {
    populate: {
      heroSlides: { populate: { image: media, mobileImage: media, video: media } },
      collectionTiles: { populate: { image: media } },
      newArrivals: section, bestSellers: section, featuredEdit: section,
      promoBanner: { populate: { image: media } },
      videoBlock: { populate: { video: media, poster: media } },
      ugcImages: media, aboutPillars: true, seo: { populate: { shareImage: media } },
    },
  });
  return res?.data ?? null;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'testimonials');
  const res = await strapiGet<{ data: Testimonial[] }>('/testimonials', { sort: ['sortOrder:asc'], pagination: { pageSize: 12 } });
  return res?.data ?? [];
}

export type ProductQuery = {
  source?: ProductSection['source'] | 'all' | 'search';
  collection?: string; category?: string; q?: string;
  sort?: string; page?: number; pageSize?: number; inStock?: boolean; min?: number; max?: number;
};

export const SORTS: Record<string, { label: string; sort: string[] }> = {
  featured: { label: 'Featured', sort: ['sortRank:desc', 'createdAt:desc'] },
  'best-selling': { label: 'Best selling', sort: ['isBestSeller:desc', 'sortRank:desc'] },
  'title-asc': { label: 'Alphabetically, A–Z', sort: ['name:asc'] },
  'title-desc': { label: 'Alphabetically, Z–A', sort: ['name:desc'] },
  'price-asc': { label: 'Price, low to high', sort: ['price:asc'] },
  'price-desc': { label: 'Price, high to low', sort: ['price:desc'] },
  'created-asc': { label: 'Date, old to new', sort: ['createdAt:asc'] },
  'created-desc': { label: 'Date, new to old', sort: ['createdAt:desc'] },
};

export async function getProducts(query: ProductQuery) {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'products');
  const and: any[] = [];
  switch (query.source) {
    case 'new_arrivals': and.push({ isNewArrival: { $eq: true } }); break;
    case 'best_sellers': and.push({ isBestSeller: { $eq: true } }); break;
    case 'on_sale': and.push({ compareAtPrice: { $gt: 0 } }); break;
  }
  if (query.collection) and.push({ collections: { slug: { $eq: query.collection } } });
  if (query.category) {
    and.push({ $or: [{ categories: { slug: { $eq: query.category } } }, { categories: { parent: { slug: { $eq: query.category } } } }] });
  }
  if (query.q) {
    and.push({ $or: [{ name: { $containsi: query.q } }, { shortDescription: { $containsi: query.q } }, { color: { $containsi: query.q } }, { categories: { name: { $containsi: query.q } } }] });
  }
  if (query.inStock) {
    and.push({ $or: [{ trackInventory: { $eq: false } }, { variants: { stock: { $gt: 0 } } }, { stock: { $gt: 0 } }] });
  }
  if (query.min != null) and.push({ price: { $gte: query.min } });
  if (query.max != null) and.push({ price: { $lte: query.max } });

  const res = await strapiGet<{ data: Product[]; meta: { pagination: { page: number; pageCount: number; total: number } } }>('/products', {
    filters: and.length ? { $and: and } : undefined,
    sort: (SORTS[query.sort || 'featured'] || SORTS.featured).sort,
    populate: cardPopulate,
    pagination: { page: query.page || 1, pageSize: query.pageSize || PAGE_SIZE },
  });
  return { products: res?.data ?? [], pagination: res?.meta?.pagination ?? { page: 1, pageCount: 0, total: 0 } };
}

export async function getSectionProducts(section?: ProductSection | null) {
  if (!section) return [];
  const limit = section.limit || 8;
  if (section.source === 'collection') return (await getProducts({ collection: section.collection?.slug, pageSize: limit })).products;
  if (section.source === 'category') return (await getProducts({ category: section.category?.slug, pageSize: limit })).products;
  return (await getProducts({ source: section.source, pageSize: limit })).products;
}

export async function getProduct(slug: string): Promise<Product | null> {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'products', `product:${slug}`);
  const res = await strapiGet<{ data: Product[] }>('/products', {
    filters: { slug: { $eq: slug } },
    populate: {
      images: media, variants: true, seo: { populate: { shareImage: media } },
      categories: { fields: ['name', 'slug'] }, collections: { fields: ['name', 'slug'] },
      relatedProducts: { populate: cardPopulate },
    },
  });
  return res?.data?.[0] ?? null;
}

export async function getRelated(p: Product, limit = 10) {
  if (p.relatedProducts?.length) return p.relatedProducts.slice(0, limit);
  const cat = p.categories?.[0]?.slug;
  const { products } = await getProducts({ category: cat, pageSize: limit + 1 });
  return products.filter((x) => x.slug !== p.slug).slice(0, limit);
}

/** Resolves /collections/[slug] – a curated collection, a category or a built-in list. */
export const SMART_COLLECTIONS: Record<string, { name: string; source: ProductQuery['source']; description?: string }> = {
  all: { name: 'All products', source: 'all' },
  'new-arrivals': { name: 'New arrivals', source: 'new_arrivals', description: 'Fresh styles for every moment.' },
  'best-sellers': { name: 'Best sellers', source: 'best_sellers', description: 'The pieces everyone is wearing.' },
  sale: { name: 'Sale', source: 'on_sale', description: 'Favourites at special prices – while sizes last.' },
};

export async function getListing(slug: string): Promise<{ kind: 'smart' | 'collection' | 'category'; taxon: Partial<Taxon> & { name: string } } | null> {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'taxonomy');
  if (SMART_COLLECTIONS[slug]) return { kind: 'smart', taxon: { slug, ...SMART_COLLECTIONS[slug] } };
  const populate = { image: media, banner: media, seo: { populate: { shareImage: media } } };
  const col = await strapiGet<{ data: Taxon[] }>('/collections', { filters: { slug: { $eq: slug } }, populate });
  if (col?.data?.[0]) return { kind: 'collection', taxon: col.data[0] };
  const cat = await strapiGet<{ data: Taxon[] }>('/categories', {
    filters: { slug: { $eq: slug } }, populate: { ...populate, children: { fields: ['name', 'slug'] } },
  });
  if (cat?.data?.[0]) return { kind: 'category', taxon: cat.data[0] };
  return null;
}

export async function getPage(slug: string): Promise<Page | null> {
  'use cache';
  cacheLife('minutes'); cacheTag('strapi', 'pages');
  const res = await strapiGet<{ data: Page[] }>('/pages', { filters: { slug: { $eq: slug } }, populate: { seo: { populate: { shareImage: media } } } });
  return res?.data?.[0] ?? null;
}

export async function getSitemapEntries() {
  'use cache';
  cacheLife('hours'); cacheTag('strapi');
  const [products, cols, cats, pages] = await Promise.all([
    strapiGet<{ data: { slug: string; updatedAt: string }[] }>('/products', { fields: ['slug', 'updatedAt'], pagination: { pageSize: 1000 } }),
    strapiGet<{ data: { slug: string; updatedAt: string }[] }>('/collections', { fields: ['slug', 'updatedAt'], pagination: { pageSize: 200 } }),
    strapiGet<{ data: { slug: string; updatedAt: string }[] }>('/categories', { fields: ['slug', 'updatedAt'], pagination: { pageSize: 200 } }),
    strapiGet<{ data: { slug: string; updatedAt: string }[] }>('/pages', { fields: ['slug', 'updatedAt'], pagination: { pageSize: 200 } }),
  ]);
  return { products: products?.data ?? [], collections: [...(cols?.data ?? []), ...(cats?.data ?? [])], pages: pages?.data ?? [] };
}
