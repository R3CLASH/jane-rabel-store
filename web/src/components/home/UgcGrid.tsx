import type { Homepage } from '@/lib/types';
import StrapiImage from '../ui/StrapiImage';
import SectionHeading from '../ui/SectionHeading';

export default function UgcGrid({ data }: { data: Homepage }) {
  const imgs = data.ugcImages || [];
  if (!imgs.length) return null;
  return (
    <section className="theme-dark border-t border-line py-16 md:py-24">
      <div className="container-x">
        <SectionHeading eyebrow={data.instagramHandle} heading={data.ugcHeading} />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 lg:grid-cols-6">
          {imgs.slice(0, 6).map((m) => (
            <a key={m.id} href={data.instagramUrl || '#'} target="_blank" rel="noopener noreferrer" className="group relative aspect-square overflow-hidden bg-panel" aria-label="View on Instagram">
              <StrapiImage media={m} fill sizes="(min-width: 1024px) 16vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-brand/0 transition-colors group-hover:bg-ink/30" />
            </a>
          ))}
        </div>
        {data.ugcText && <p className="mt-8 text-center text-sm text-mute">{data.ugcText}</p>}
      </div>
    </section>
  );
}
