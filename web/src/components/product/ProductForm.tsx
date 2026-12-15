'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '@/lib/cart';
import { formatPrice } from '@/lib/format';
import { IconMinus, IconPlus } from '../ui/Icons';

type Props = {
  product: { documentId: string; slug: string; name: string; price: number; compareAtPrice: number | null; image: string | null; trackInventory: boolean; stock: number };
  variants: { size: string; stock: number; price?: number | null }[];
  sizeGuide?: React.ReactNode;
};

export default function ProductForm({ product, variants, sizeGuide }: Props) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const firstAvailable = variants.find((v) => v.stock > 0)?.size ?? null;
  const [size, setSize] = useState<string | null>(variants.length === 1 ? firstAvailable : null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const chosen = variants.find((v) => v.size === size);
  const maxQty = variants.length ? (chosen?.stock ?? 0) : product.trackInventory ? product.stock : 20;
  const soldOut = variants.length ? variants.every((v) => v.stock <= 0) : product.trackInventory && product.stock <= 0;
  const price = chosen?.price ?? product.price;

  function addToBag(buyNow = false) {
    if (variants.length && !size) { setError('Please select a size.'); return; }
    setError('');
    add({ documentId: product.documentId, slug: product.slug, name: product.name, image: product.image, size, price, compareAtPrice: product.compareAtPrice, maxQty: Math.min(maxQty, 20) }, qty);
    if (buyNow) { useCart.getState().setOpen(false); router.push('/checkout'); }
  }

  return (
    <div className="space-y-6">
      {variants.length > 0 && (
        <fieldset>
          <div className="mb-3 flex items-center justify-between">
            <legend className="text-[12px] uppercase tracking-[var(--tracking-wide2)]">Size{size ? <span className="ml-2 text-mute normal-case tracking-normal">{size}</span> : null}</legend>
            {sizeGuide && <button type="button" onClick={() => setGuideOpen(true)} className="text-[11px] uppercase tracking-[var(--tracking-wide2)] text-gold underline underline-offset-4">Size guide</button>}
          </div>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button key={v.size} type="button" disabled={v.stock <= 0} onClick={() => { setSize(v.size); setQty(1); setError(''); }} aria-pressed={size === v.size}
                className={`min-w-[86px] border px-3 py-2.5 text-[12px] transition-colors disabled:cursor-not-allowed disabled:text-mute/50 disabled:line-through
                  ${size === v.size ? 'border-gold bg-brand text-ink' : 'border-ivory/20 hover:border-gold'}`}>
                {v.size}
              </button>
            ))}
          </div>
          {chosen && chosen.stock > 0 && chosen.stock <= 3 && <p className="mt-3 text-xs text-gold">Only {chosen.stock} left in this size</p>}
        </fieldset>
      )}

      <div className="flex items-center gap-4">
        <span className="text-[12px] uppercase tracking-[var(--tracking-wide2)]">Quantity</span>
        <div className="flex items-center border border-ivory/20">
          <button type="button" aria-label="Decrease quantity" className="p-3 hover:text-gold" onClick={() => setQty((q) => Math.max(1, q - 1))}><IconMinus className="h-4 w-4" /></button>
          <span className="w-8 text-center text-sm" aria-live="polite">{qty}</span>
          <button type="button" aria-label="Increase quantity" className="p-3 hover:text-gold" onClick={() => setQty((q) => Math.min(Math.max(1, maxQty || 1), 20, q + 1))}><IconPlus className="h-4 w-4" /></button>
        </div>
      </div>

      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <div className="grid gap-3">
        <button type="button" className="btn-outline w-full py-4" disabled={soldOut} onClick={() => addToBag(false)}>
          {soldOut ? 'Sold out' : `Add to bag · ${formatPrice(price * qty)}`}
        </button>
        {!soldOut && <button type="button" className="btn-gold w-full py-4" onClick={() => addToBag(true)}>Buy it now</button>}
      </div>

      {guideOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Size guide">
          <div className="absolute inset-0 bg-ink/75" onClick={() => setGuideOpen(false)} />
          <div className="relative max-h-[85vh] w-full max-w-xl animate-fade-in overflow-y-auto border border-line bg-coal p-8">
            <button type="button" onClick={() => setGuideOpen(false)} className="absolute right-4 top-4 text-[11px] uppercase tracking-[var(--tracking-wide2)] hover:text-gold">Close</button>
            <h2 className="h-display mb-4 text-lg">Size guide</h2>
            {sizeGuide}
          </div>
        </div>
      )}
    </div>
  );
}
