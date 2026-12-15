'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { IconPlay } from '../ui/Icons';

export default function VideoBlock({ eyebrow, title, subtitle, video, poster, ctaLabel, ctaUrl }: {
  eyebrow?: string; title?: string; subtitle?: string; video?: string | null; poster?: string | null; ctaLabel?: string; ctaUrl?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  if (!video && !poster) return null;
  const play = () => { if (ref.current) { ref.current.play(); setPlaying(true); } };
  return (
    <section className="theme-dark relative h-[70svh] min-h-[460px] overflow-hidden bg-coal">
      {video ? (
        <video ref={ref} className="h-full w-full object-cover" src={video} poster={poster || undefined} loop playsInline muted={!playing} controls={playing} preload="none" />
      ) : poster ? (
        <Image src={poster} alt={title || ''} fill sizes="100vw" className="object-cover" />
      ) : null}
      {!playing && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/45 px-6 text-center">
          {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
          {title && <h2 className="h-display text-3xl tracking-[0.22em] md:text-5xl">{title}</h2>}
          {subtitle && <p className="mt-4 text-ivory/80">{subtitle}</p>}
          <div className="mt-8 flex items-center gap-4">
            {video && (
              <button onClick={play} aria-label="Play video" className="grid h-14 w-14 place-items-center rounded-full border border-gold text-gold transition-colors hover:bg-brand hover:text-ink">
                <IconPlay className="ml-0.5 h-5 w-5" />
              </button>
            )}
            {ctaUrl && <Link href={ctaUrl} className="btn-outline">{ctaLabel || 'Shop now'}</Link>}
          </div>
        </div>
      )}
    </section>
  );
}
