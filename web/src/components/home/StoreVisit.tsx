import type { Global } from '@/lib/types';
import StrapiImage from '../ui/StrapiImage';
import { IconPin } from '../ui/Icons';

export default function StoreVisit({ g }: { g?: Global | null }) {
  if (!g?.storeVisitTitle) return null;
  return (
    <section className="theme-dark grid border-t border-line md:grid-cols-2">
      <div className="relative min-h-[340px] bg-panel md:min-h-[520px]">
        <StrapiImage media={g.storeVisitImage} alt={g.storeVisitTitle} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col justify-center gap-5 px-6 py-16 md:px-16">
        <p className="eyebrow">Visit us</p>
        <h2 className="h-display text-2xl md:text-[30px]">{g.storeVisitTitle}</h2>
        <p className="max-w-md leading-7 text-ivory/80">{g.storeVisitText}</p>
        {(g.storeAddress || g.storeHours) && (
          <div className="flex gap-3 text-sm text-mute">
            <IconPin className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <div>{g.storeAddress && <p>{g.storeAddress}</p>}{g.storeHours && <p>{g.storeHours}</p>}</div>
          </div>
        )}
        {g.storeDirectionUrl && <a href={g.storeDirectionUrl} target="_blank" rel="noopener noreferrer" className="btn-outline mt-3 self-start">Store directions</a>}
      </div>
    </section>
  );
}
