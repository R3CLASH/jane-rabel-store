import Link from 'next/link';
import type { Product } from '@/lib/types';
import { formatPrice, hasOptions, isOnSale, isSoldOut } from '@/lib/format';
import StrapiImage from '../ui/StrapiImage';
import QuickAdd from './QuickAdd';
import { mediaUrl } from '@/lib/strapi';

export default function ProductCard({ product, priority = false, sizes }: { product: Product; priority?: boolean; sizes?: string }) {
  const images = (product.images || []).filter((m) => m.mime?.startsWith('image') ?? true);
  const [a, b] = images;
  const sale = isOnSale(product);
  const soldOut = isSoldOut(product);
  const href = `/products/${product.slug}`;
  return (
    <article className="group relative flex flex-col">
      <Link href={href} className="relative block aspect-[3/4] overflow-hidden bg-panel" aria-label={product.name}>
        <StrapiImage media={a} alt={a?.alternativeText || product.name} fill priority={priority}
          sizes={sizes || '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw'}
          className={`object-cover transition-all duration-700 ${b ? 'group-hover:opacity-0' : 'group-hover:scale-105'}`} />
        {b && (
          <StrapiImage media={b} alt="" fill sizes={sizes || '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw'}
            className="scale-105 object-cover opacity-0 transition-all duration-700 group-hover:scale-100 group-hover:opacity-100" />
        )}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {soldOut && <span className="bg-[#f4efe6] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[var(--tracking-wide2)] text-ink">Sold out</span>}
          {!soldOut && sale && (
            <span className="bg-brand px-2.5 py-1 text-[10px] font-medium uppercase tracking-[var(--tracking-wide2)] text-ink">
              Save {formatPrice(Number(product.compareAtPrice) - Number(product.price))}
            </span>
          )}
        </div>
      </Link>
      {!soldOut && (
        <QuickAdd
          product={{
            documentId: product.documentId, slug: product.slug, name: product.name, price: Number(product.price),
            compareAtPrice: product.compareAtPrice ?? null, image: mediaUrl(a?.formats?.small?.url || a?.url),
            variants: (product.variants || []).map((v) => ({ size: v.size, stock: product.trackInventory ? Number(v.stock) : 99 })),
            trackInventory: product.trackInventory, stock: Number(product.stock ?? 0),
          }}
          label={hasOptions(product) ? 'Choose options' : 'Add to bag'}
        />
      )}
      <div className="mt-4 flex flex-col items-center gap-1.5 text-center">
        <Link href={href} className="text-[12px] uppercase tracking-[var(--tracking-wide2)] text-ivory transition-colors hover:text-gold">{product.name}</Link>
        <p className="flex items-center gap-2 text-[13px]">
          <span className={sale ? 'text-gold' : 'text-ivory/85'}>{formatPrice(product.price)}</span>
          {sale && <s className="text-mute">{formatPrice(product.compareAtPrice)}</s>}
        </p>
      </div>
    </article>
  );
}
