'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cartSubtotal, useCart } from '@/lib/cart';
import { formatPrice } from '@/lib/format';
import { IconClose, IconMinus, IconPlus } from '../ui/Icons';
import FreeShippingBar from './FreeShippingBar';

export default function CartDrawer({ freeShippingThreshold }: { freeShippingThreshold: number }) {
  const { items, open, setOpen, setQty, remove } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, setOpen]);
  if (!mounted || !open) return null;
  const subtotal = cartSubtotal(items);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md animate-fade-in flex-col border-l border-line bg-coal">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="h-display text-sm">Your bag</h2>
          <button aria-label="Close bag" onClick={() => setOpen(false)} className="hover:text-gold"><IconClose className="h-6 w-6" /></button>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
            <p className="text-sm text-mute">Your bag is empty.</p>
            <Link href="/collections/new-arrivals" onClick={() => setOpen(false)} className="btn-outline">Shop new arrivals</Link>
          </div>
        ) : (
          <>
            <div className="px-6 pt-5"><FreeShippingBar subtotal={subtotal} threshold={freeShippingThreshold} /></div>
            <ul className="flex-1 divide-y divide-ivory/10 overflow-y-auto px-6">
              {items.map((i) => (
                <li key={i.key} className="flex gap-4 py-5">
                  <Link href={`/products/${i.slug}`} onClick={() => setOpen(false)} className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden bg-panel">
                    {i.image && <Image src={i.image} alt={i.name} fill sizes="80px" className="object-cover" />}
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <Link href={`/products/${i.slug}`} onClick={() => setOpen(false)} className="text-[13px] uppercase tracking-[var(--tracking-wide2)] hover:text-gold">{i.name}</Link>
                    {i.size && <p className="mt-1 text-xs text-mute">Size: {i.size}</p>}
                    <p className="mt-1 text-sm text-gold">{formatPrice(i.price)}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center border border-ivory/15">
                        <button aria-label="Decrease quantity" className="p-2 hover:text-gold" onClick={() => setQty(i.key, i.quantity - 1)}><IconMinus className="h-3.5 w-3.5" /></button>
                        <span className="w-7 text-center text-sm">{i.quantity}</span>
                        <button aria-label="Increase quantity" className="p-2 hover:text-gold" onClick={() => setQty(i.key, i.quantity + 1)}><IconPlus className="h-3.5 w-3.5" /></button>
                      </div>
                      <button onClick={() => remove(i.key)} className="-my-3 py-3 pl-3 text-[11px] uppercase tracking-[var(--tracking-wide2)] text-mute underline-offset-4 hover:text-gold hover:underline">Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-4 border-t border-line px-6 py-6">
              <div className="flex justify-between text-sm"><span className="uppercase tracking-[var(--tracking-wide2)]">Subtotal</span><span className="text-gold">{formatPrice(subtotal)}</span></div>
              <p className="text-xs text-mute">Delivery and discount codes are calculated at checkout.</p>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn-gold w-full">Checkout</Link>
              <Link href="/cart" onClick={() => setOpen(false)} className="btn-ghost w-full">View bag</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
