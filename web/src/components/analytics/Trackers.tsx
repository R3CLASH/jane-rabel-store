'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { track } from '@/lib/track';

/** Records a page view on every route change. Rendered once in the root layout. */
export function PageViewTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const last = useRef('');
  useEffect(() => {
    const key = `${pathname}?${search}`;
    if (key === last.current) return;
    last.current = key;
    track('pageview');
  }, [pathname, search]);
  return null;
}

/** Records what shoppers search for, and whether anything was found. */
export function SearchTracker({ query, results }: { query: string; results: number }) {
  useEffect(() => { if (query) track('search', { query, results }); }, [query, results]);
  return null;
}
