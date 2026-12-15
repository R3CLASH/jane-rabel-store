'use client';
import { useState } from 'react';
import { useCart } from '@/lib/cart';

type QP = {
  documentId: string; slug: string; name: string; price: number; compareAtPrice: number | null; image: string | null;
  variants: { size: string; stock: number }[]; trackInventory: boolean; stock: number;
};

/** Hover "quick add" on product cards – pick a size without leaving the grid. */
export default function QuickAdd({ product, label }: { product: QP; label: string }) {
  const add = useCart((s) => s.add);
  const [open, setOpen] = useState(false);
  const single = product.variants.length <= 1;

  const addSize = (size: string | null, stock: number) => {
    add({ documentId: product.documentId, slug: product.slug, name: product.name, image: product.image, size, price: product.price, compareAtPrice: product.compareAtPrice, maxQty: stock }, 1);
    setOpen(false);
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[3/4] md:block">
      <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 group-hover:pointer-events-auto focus-within:pointer-events-auto transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100">
        {open && !single ? (
          <div className="on-media bg-ink/95 p-3 backdrop-blur">
            <p className="mb-2 text-center text-[10px] uppercase tracking-[var(--tracking-brand)] text-mute">Select size</p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {product.variants.map((v) => (
                <button key={v.size} disabled={v.stock <= 0} onClick={() => addSize(v.size, v.stock)}
                  className="min-w-12 border border-ivory/20 px-2 py-1.5 text-[11px] text-ivory hover:border-gold hover:text-gold disabled:opacity-30 disabled:line-through">
                  {v.size.split(' - ').pop()}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button className="btn-gold w-full py-3" onClick={() => single ? addSize(product.variants[0]?.size ?? null, product.variants[0]?.stock ?? (product.trackInventory ? product.stock : 99)) : setOpen(true)}>
            {single ? 'Add to bag' : label}
          </button>
        )}
      </div>
    </div>
  );
}
