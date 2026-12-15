'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cartSubtotal, useCart } from '@/lib/cart';
import { formatPrice } from '@/lib/format';
import { IconMinus, IconPlus } from '@/components/ui/Icons';

export default function CartView() {
  const { items, setQty, remove } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="container-x min-h-[50vh] py-16" />;
  return (
    <div className="container-x py-16">
      <h1 className="h-display mb-12 text-center text-2xl">Your bag</h1>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-6 py-10"><p className="text-mute">Your bag is empty.</p><Link href="/collections/new-arrivals" className="btn-outline">Continue shopping</Link></div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
          <ul className="divide-y divide-line border-y border-line">
            {items.map((i) => (
              <li key={i.key} className="flex gap-5 py-6">
                <Link href={`/products/${i.slug}`} className="relative aspect-[3/4] w-24 shrink-0 bg-panel md:w-28">{i.image && <Image src={i.image} alt={i.name} fill sizes="112px" className="object-cover" />}</Link>
                <div className="flex flex-1 flex-col gap-1">
                  <Link href={`/products/${i.slug}`} className="text-[13px] uppercase tracking-[var(--tracking-wide2)] hover:text-gold">{i.name}</Link>
                  {i.size && <p className="text-xs text-mute">Size: {i.size}</p>}
                  <p className="text-sm text-gold">{formatPrice(i.price)}</p>
                  <div className="mt-auto flex items-center gap-5 pt-3">
                    <div className="flex items-center border border-ivory/15">
                      <button aria-label="Decrease quantity" className="p-2.5 hover:text-gold" onClick={() => setQty(i.key, i.quantity - 1)}><IconMinus className="h-3.5 w-3.5" /></button>
                      <span className="w-8 text-center text-sm">{i.quantity}</span>
                      <button aria-label="Increase quantity" className="p-2.5 hover:text-gold" onClick={() => setQty(i.key, i.quantity + 1)}><IconPlus className="h-3.5 w-3.5" /></button>
                    </div>
                    <button onClick={() => remove(i.key)} className="-my-3 py-3 pl-3 text-[11px] uppercase tracking-[var(--tracking-wide2)] text-mute hover:text-gold">Remove</button>
                  </div>
                </div>
                <p className="hidden text-sm md:block">{formatPrice(i.price * i.quantity)}</p>
              </li>
            ))}
          </ul>
          <aside className="h-fit space-y-5 border border-line bg-coal p-7">
            <div className="flex justify-between"><span className="text-[12px] uppercase tracking-[var(--tracking-wide2)]">Subtotal</span><span className="text-gold">{formatPrice(cartSubtotal(items))}</span></div>
            <p className="text-xs text-mute">Delivery and discount codes are applied at checkout.</p>
            <Link href="/checkout" className="btn-gold w-full">Checkout</Link>
            <Link href="/collections/all" className="btn-ghost w-full">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
