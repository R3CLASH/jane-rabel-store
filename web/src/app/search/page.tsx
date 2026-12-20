import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getProducts } from '@/lib/data';
import ProductGrid from '@/components/product/ProductGrid';
import { SearchTracker } from '@/components/analytics/Trackers';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

async function Results({ searchParams }: { searchParams: PageProps<'/search'>['searchParams'] }) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : '';
  const { products, pagination } = q ? await getProducts({ q, pageSize: 48 }) : { products: [], pagination: { total: 0 } };
  return (
    <>
      <form action="/search" className="mx-auto mb-12 flex max-w-xl gap-3" role="search">
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search for dresses, tops, sets…" className="field" />
        <button className="btn-gold">Search</button>
      </form>
      {q && <p className="mb-8 text-center text-sm text-mute">{pagination.total} {pagination.total === 1 ? 'result' : 'results'} for “{q}”</p>}
      {q ? <ProductGrid products={products} /> : null}
      {q ? <SearchTracker query={q} results={pagination.total} /> : null}
    </>
  );
}

export default function SearchPage(props: PageProps<'/search'>) {
  return (
    <div className="container-x py-16">
      <h1 className="h-display mb-10 text-center text-2xl">Search</h1>
      <Suspense fallback={<div className="mx-auto h-12 max-w-xl animate-pulse bg-panel" />}><Results searchParams={props.searchParams} /></Suspense>
    </div>
  );
}
