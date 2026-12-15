'use client';
import { useRef, type ReactNode } from 'react';
import { IconChevron } from '../ui/Icons';

/** Horizontal scroll-snap carousel. Children are rendered on the server. */
export default function ProductCarousel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 md:mx-0 md:gap-6 md:px-0">
        {children}
      </div>
      <button aria-label="Previous" onClick={() => scroll(-1)} className="absolute -left-4 top-[38%] hidden h-11 w-11 place-items-center border border-line bg-surface/90 text-ivory hover:text-gold lg:grid">
        <IconChevron className="h-5 w-5 rotate-180" />
      </button>
      <button aria-label="Next" onClick={() => scroll(1)} className="absolute -right-4 top-[38%] hidden h-11 w-11 place-items-center border border-line bg-surface/90 text-ivory hover:text-gold lg:grid">
        <IconChevron className="h-5 w-5" />
      </button>
    </div>
  );
}

export function CarouselItem({ children }: { children: ReactNode }) {
  return <div className="w-[46%] shrink-0 snap-start md:w-[31%] xl:w-[23.5%]">{children}</div>;
}
