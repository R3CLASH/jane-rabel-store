import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getListing, getProducts, SORTS, type ProductQuery } from '@/lib/data';
import { mediaUrl } from '@/lib/strapi';
import ProductGrid from '@/components/product/ProductGrid';
import Toolbar from '@/components/collection/Toolbar';
import Pagination from '@/components/collection/Pagination';
import StrapiImage from '@/components/ui/StrapiImage';

type Props = PageProps<'/collections/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListing(slug);
  if (!listing) return { title: 'Not found' };
  const t = listing.taxon;
  return {
    title: t.seo?.metaTitle || t.name,
    description: t.seo?.metaDescription || t.description || `Shop ${t.name} at Jane Rabel. Islandwide delivery across Sri Lanka.`,
    alternates: { canonical: `/collections/${slug}` },
    openGraph: { images: mediaUrl(t.banner?.url || t.image?.url) ? [mediaUrl(t.banner?.url || t.image?.url)!] : undefined },
  };
}

async function Header({ params }: { params: Props['params'] }) {
  const { slug } = await params;
  const listing = await getListing(slug);
  if (!listing) notFound();
  const t = listing.taxon;
  const banner = t.banner || t.image;
  return (
    <>
      <section className={`theme-dark relative flex items-end overflow-hidden ${banner ? 'h-[38svh] min-h-[280px]' : 'pt-16'}`}>
        {banner && (<><StrapiImage media={banner} alt={t.name} fill priority sizes="100vw" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/50 to-ink/20" /></>)}
        <div className="container-x relative pb-10 text-center">
          <nav aria-label="Breadcrumb" className="mb-4 text-[11px] uppercase tracking-[var(--tracking-wide2)] text-mute">
            <Link href="/" className="hover:text-gold">Home</Link> <span className="mx-2">/</span> <span className="text-ivory/80">{t.name}</span>
          </nav>
          <h1 className="h-display text-2xl md:text-4xl">{t.name}</h1>
          {t.description && <p className="mx-auto mt-4 max-w-xl text-sm text-ivory/75">{t.description}</p>}
        </div>
      </section>
      {listing.kind === 'category' && t.children && t.children.length > 0 && (
        <div className="container-x mt-8 flex flex-wrap justify-center gap-2">
          {t.children.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[var(--tracking-wide2)] hover:border-gold hover:text-gold">{c.name}</Link>
          ))}
        </div>
      )}
    </>
  );
}

async function Results({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const listing = await getListing(slug);
  if (!listing) return null;
  const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : undefined);
  const page = Math.max(1, Number(one('page')) || 1);
  const q: ProductQuery = {
    sort: one('sort') && SORTS[one('sort')!] ? one('sort') : 'featured', page,
    inStock: one('instock') === '1',
    min: one('min') ? Number(one('min')) : undefined, max: one('max') ? Number(one('max')) : undefined,
  };
  if (listing.kind === 'smart') q.source = (listing.taxon as any).source;
  if (listing.kind === 'collection') q.collection = slug;
  if (listing.kind === 'category') q.category = slug;
  const { products, pagination } = await getProducts(q);
  return (
    <>
      <Toolbar total={pagination.total} sorts={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} />
      <ProductGrid products={products} />
      <Pagination page={pagination.page} pageCount={pagination.pageCount} basePath={`/collections/${slug}`}
        params={{ sort: one('sort'), instock: one('instock'), min: one('min'), max: one('max') }} />
    </>
  );
}

export default function CollectionPage(props: Props) {
  return (
    <>
      <Suspense fallback={<div className="h-[38svh] min-h-[280px] bg-coal" />}>
        <Header params={props.params} />
      </Suspense>
      <div className="container-x py-10 md:py-14">
        <Suspense fallback={<div className="grid grid-cols-2 gap-6 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse bg-panel" />)}</div>}>
          <Results {...props} />
        </Suspense>
      </div>
    </>
  );
}
