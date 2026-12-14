import { cacheLife } from 'next/cache';

/** Current year for the footer – cached for a day so the page shell stays static. */
export default async function Year() {
  'use cache';
  cacheLife('days');
  return <>{new Date().getFullYear()}</>;
}
