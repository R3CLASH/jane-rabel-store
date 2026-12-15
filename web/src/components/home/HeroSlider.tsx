'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { IconChevron } from '../ui/Icons';

type Slide = { eyebrow?: string; title?: string; subtitle?: string; image?: string | null; mobileImage?: string | null; video?: string | null; ctaLabel?: string; ctaUrl?: string };

export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);
  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => go(1), 6500);
    return () => clearInterval(t);
  }, [n, paused, go]);
  if (!n) return null;

  return (
    <section className="theme-dark relative h-[78svh] min-h-[520px] w-full overflow-hidden bg-coal md:h-[88svh]" aria-roledescription="carousel" aria-label="Featured"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {slides.map((s, idx) => (
        <div key={idx} className={`absolute inset-0 transition-opacity duration-1000 ${idx === i ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          aria-roledescription="slide" aria-label={`${idx + 1} of ${n}`} aria-hidden={idx !== i}>
          {s.video ? (
            <video className="h-full w-full object-cover" src={s.video} poster={s.image || undefined} autoPlay muted loop playsInline />
          ) : s.image ? (
            <picture>
              {s.mobileImage && <source media="(max-width: 767px)" srcSet={s.mobileImage} />}
              <Image src={s.image} alt={s.title || ''} fill priority={idx === 0} sizes="100vw" className={`object-cover transition-transform duration-[7000ms] ${idx === i ? 'scale-105' : 'scale-100'}`} />
            </picture>
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-ink/20" />
          <div className="absolute inset-x-0 bottom-16 flex flex-col items-center px-6 text-center md:bottom-24">
            {s.eyebrow && <p className="eyebrow mb-4">{s.eyebrow}</p>}
            {s.title && <h2 className="h-display text-3xl tracking-[0.22em] md:text-5xl">{s.title}</h2>}
            {s.subtitle && <p className="mt-4 max-w-md text-sm text-ivory/80 md:text-base">{s.subtitle}</p>}
            {s.ctaUrl && <Link href={s.ctaUrl} className="btn-outline mt-8 border-ivory/70 text-ivory hover:border-gold">{s.ctaLabel || 'Shop now'}</Link>}
          </div>
        </div>
      ))}
      {n > 1 && (
        <>
          <button aria-label="Previous slide" onClick={() => go(-1)} className="absolute left-4 top-1/2 hidden -translate-y-1/2 p-2 text-ivory/70 hover:text-gold md:block"><IconChevron className="h-7 w-7 rotate-180" /></button>
          <button aria-label="Next slide" onClick={() => go(1)} className="absolute right-4 top-1/2 hidden -translate-y-1/2 p-2 text-ivory/70 hover:text-gold md:block"><IconChevron className="h-7 w-7" /></button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2">
            {slides.map((_, idx) => (
              <button key={idx} aria-label={`Go to slide ${idx + 1}`} aria-current={idx === i} onClick={() => setI(idx)} className="group grid h-11 place-items-center px-1.5">
                <span className={`block h-[2px] transition-all ${idx === i ? 'w-10 bg-brand' : 'w-5 bg-ivory/40 group-hover:bg-ivory/70'}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
