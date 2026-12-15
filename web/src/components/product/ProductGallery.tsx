'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';

type Img = { url: string; alt: string; width?: number | null; height?: number | null; isVideo?: boolean };

/** Desktop: stacked full-height images. Mobile: swipeable slider with dots. */
export default function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  if (!images.length) return <div className="aspect-[3/4] bg-panel" />;
  const onScroll = () => {
    const el = track.current; if (!el) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  };
  const media = (img: Img, i: number, sizes: string) => img.isVideo
    ? <video src={img.url} className="h-full w-full object-cover" autoPlay muted loop playsInline />
    : <Image src={img.url} alt={img.alt || `${name} – image ${i + 1}`} fill priority={i === 0} sizes={sizes} className="object-cover" />;
  return (
    <>
      <div className="relative md:hidden">
        <div ref={track} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
          {images.map((img, i) => (
            <div key={img.url} className="relative aspect-[3/4] w-full shrink-0 snap-center bg-panel">{media(img, i, '100vw')}</div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {images.map((_, i) => <span key={i} className={`h-[2px] ${i === active ? 'w-8 bg-brand' : 'w-4 bg-ivory/40'}`} />)}
          </div>
        )}
      </div>
      <div className="hidden gap-1 md:grid">
        {images.map((img, i) => (
          <div key={img.url} className="relative aspect-[3/4] w-full bg-panel">{media(img, i, '50vw')}</div>
        ))}
      </div>
    </>
  );
}
