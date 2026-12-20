'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { formatPrice } from '@/lib/format';
import { track } from '@/lib/track';

export default function SuccessView() {
  const sp = useSearchParams();
  const orderNumber = sp.get('order');
  const [last, setLast] = useState<any>(null);
  useEffect(() => {
    try { const d = JSON.parse(sessionStorage.getItem('jr-last-order') || 'null'); if (d?.orderNumber === orderNumber) setLast(d); } catch {}
  }, [orderNumber]);
  useEffect(() => {
    if (!orderNumber) return;
    const key = `jr-tracked-${orderNumber}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch {}
    track('purchase', { orderNumber });
  }, [orderNumber]);
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow mb-4">Thank you</p>
      <h1 className="h-display text-2xl md:text-3xl">Your order is confirmed</h1>
      {orderNumber && <p className="mt-5 text-mute">Order number <span className="text-gold">{orderNumber}</span></p>}
      {last?.total != null && <p className="mt-1 text-mute">Total {formatPrice(last.total)}</p>}
      {last?.payment?.type === 'bank_transfer' && (
        <div className="mt-8 max-w-md border border-line bg-coal p-6 text-left text-sm">
          <p className="mb-3 text-[12px] uppercase tracking-[var(--tracking-wide2)] text-gold">Bank transfer details</p>
          <p className="whitespace-pre-line text-ivory/80">{last.payment.details}</p>
        </div>
      )}
      <p className="mt-8 max-w-md text-sm text-mute">We will contact you to confirm delivery. You can check your order status any time with your order number and email.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/track-order" className="btn-outline">Track order</Link>
        <Link href="/collections/new-arrivals" className="btn-gold">Continue shopping</Link>
      </div>
    </div>
  );
}
