'use client';
import { useEffect, useState } from 'react';
import { IconStar } from '../ui/Icons';

export default function Testimonials({ eyebrow, heading, items }: { eyebrow?: string; heading?: string; items: { name: string; quote: string; rating: number }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 7000);
    return () => clearInterval(t);
  }, [items.length]);
  if (!items.length) return null;
  const t = items[i];
  return (
    <section className="theme-dark border-t border-line py-16 md:py-24">
      <div className="container-x flex flex-col items-center text-center">
        {eyebrow && <p className="mb-3 max-w-xl text-[11px] uppercase tracking-[var(--tracking-brand)] text-mute">{eyebrow}</p>}
        {heading && <h2 className="h-display mb-10 text-xl md:text-[28px]">{heading}</h2>}
        <div key={i} className="min-h-[160px] max-w-2xl animate-fade-in" aria-live="polite">
          <div className="mb-5 flex justify-center gap-1 text-gold">
            {Array.from({ length: t.rating || 5 }).map((_, k) => <IconStar key={k} className="h-4 w-4 fill-gold" />)}
          </div>
          <blockquote className="text-lg font-light leading-8 text-ivory/90 md:text-xl">“{t.quote}”</blockquote>
          <p className="mt-6 text-[12px] uppercase tracking-[var(--tracking-brand)] text-gold">— {t.name}</p>
        </div>
        {items.length > 1 && (
          <div className="mt-5 flex">
            {items.map((_, k) => (
              <button key={k} aria-label={`Go to review ${k + 1}`} onClick={() => setI(k)} className="grid h-11 place-items-center px-1.5"><span className={`block h-[2px] transition-all ${k === i ? 'w-10 bg-brand' : 'w-5 bg-ivory/30'}`} /></button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
