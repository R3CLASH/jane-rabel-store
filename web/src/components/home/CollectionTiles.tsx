import Link from 'next/link';
import type { Homepage } from '@/lib/types';
import StrapiImage from '../ui/StrapiImage';

export default function CollectionTiles({ data }: { data: Homepage }) {
  const tiles = data.collectionTiles || [];
  if (!tiles.length) return null;
  return (
    <section className="bg-surface"><div className="container-x py-16 md:py-24">
      <div className="mb-10 flex flex-col items-center gap-4 text-center md:mb-14">
        {data.tilesEyebrow && <p className="max-w-xl text-[11px] italic uppercase tracking-[var(--tracking-brand)] text-mute">{data.tilesEyebrow}</p>}
        {data.tilesHeading && <h2 className="h-display text-xl md:text-[28px]">{data.tilesHeading}</h2>}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {tiles.map((t) => (
          <Link key={t.url + t.label} href={t.url} className="group relative block aspect-[4/5] overflow-hidden bg-panel">
            <StrapiImage media={t.image} alt={t.label} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" />
            <div className="absolute inset-0 bg-ink/35 transition-colors duration-500 group-hover:bg-ink/50" />
            <div className="absolute inset-3 border border-brand/0 transition-colors duration-500 group-hover:border-brand/60" />
            <span className="on-media h-display absolute inset-0 grid place-items-center px-3 text-center text-[15px] tracking-[0.22em] md:text-[20px]">{t.label}</span>
          </Link>
        ))}
      </div>
    </div></section>
  );
}
