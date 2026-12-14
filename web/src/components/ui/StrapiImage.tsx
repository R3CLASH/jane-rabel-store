import Image, { type ImageProps } from 'next/image';
import { mediaUrl } from '@/lib/strapi';
import type { Media } from '@/lib/types';

type Props = Omit<ImageProps, 'src' | 'alt'> & { media?: Media | null; alt?: string };

/** next/image wrapper for Strapi uploads (responsive, lazy, AVIF/WebP). */
export default function StrapiImage({ media, alt, fill, sizes, ...rest }: Props) {
  const src = mediaUrl(media?.url);
  if (!src) return <div className="h-full w-full bg-panel" aria-hidden />;
  return (
    <Image
      src={src}
      alt={alt ?? media?.alternativeText ?? ''}
      {...(fill ? { fill: true } : { width: media?.width || 1200, height: media?.height || 1500 })}
      sizes={sizes ?? '(min-width: 1024px) 25vw, 50vw'}
      {...rest}
    />
  );
}
