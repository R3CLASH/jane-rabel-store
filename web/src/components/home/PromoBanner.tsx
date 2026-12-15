import Link from 'next/link';
import type { Homepage } from '@/lib/types';
import StrapiImage from '../ui/StrapiImage';

export default function PromoBanner({ data }: { data?: Homepage['promoBanner'] }) {
  if (!data?.image && !data?.title) return null;
  return (
    <section className="theme-dark relative h-[70svh] min-h-[460px] overflow-hidden">
      <StrapiImage media={data.image} alt={data.title || ''} fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/40 to-transparent" />
      <div className="container-x relative flex h-full flex-col items-start justify-center">
        {data.eyebrow && <p className="eyebrow mb-4">{data.eyebrow}</p>}
        {data.title && <h2 className="h-display max-w-lg text-3xl leading-tight tracking-[0.2em] md:text-5xl">{data.title}</h2>}
        {data.subtitle && <p className="mt-5 max-w-md text-ivory/80">{data.subtitle}</p>}
        {data.ctaUrl && <Link href={data.ctaUrl} className="btn-gold mt-9">{data.ctaLabel || 'Explore'}</Link>}
      </div>
    </section>
  );
}
