'use client';
import { useState } from 'react';
import { formatPrice } from '@/lib/format';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
const LABEL: Record<string, string> = { pending: 'Received', confirmed: 'Confirmed', processing: 'Packing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded' };

export default function TrackForm() {
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(''); setOrder(null);
    const res = await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) setError(data.error || 'Order not found.'); else setOrder(data);
  }
  const step = order ? STEPS.indexOf(order.orderStatus) : -1;
  return (
    <div className="container-x max-w-3xl py-16">
      <h1 className="h-display mb-3 text-center text-2xl">Track your order</h1>
      <p className="mb-10 text-center text-sm text-mute">Enter the order number from your confirmation and the email you used at checkout.</p>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <div><label className="label" htmlFor="orderNumber">Order number</label><input id="orderNumber" name="orderNumber" required placeholder="JR-000000-0000" className="field uppercase" /></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="field" /></div>
        <button className="btn-gold self-end" disabled={busy}>{busy ? '…' : 'Track'}</button>
      </form>
      {error && <p className="mt-6 text-center text-sm text-danger" role="alert">{error}</p>}
      {order && (
        <div className="mt-12 border border-line bg-coal p-6 md:p-8">
          <div className="mb-8 flex flex-wrap justify-between gap-2">
            <p className="text-gold">{order.orderNumber}</p>
            <p className="text-sm text-mute">{LABEL[order.orderStatus]} · {formatPrice(order.total)}</p>
          </div>
          {step >= 0 && (
            <ol className="mb-8 grid grid-cols-5 gap-2">
              {STEPS.map((s, i) => (
                <li key={s} className="text-center">
                  <div className={`mb-2 h-[3px] ${i <= step ? 'bg-brand' : 'bg-ivory/15'}`} />
                  <span className={`text-[10px] uppercase tracking-[var(--tracking-wide2)] ${i <= step ? 'text-ivory' : 'text-mute'}`}>{LABEL[s]}</span>
                </li>
              ))}
            </ol>
          )}
          {order.trackingNumber && <p className="mb-6 text-sm">Courier: {order.courier || '—'} · Tracking no: <span className="text-gold">{order.trackingNumber}</span></p>}
          <ul className="divide-y divide-line text-sm">
            {order.items.map((i: any, k: number) => (
              <li key={k} className="flex justify-between py-3"><span>{i.name}{i.size ? ` – ${i.size}` : ''} × {i.quantity}</span><span>{formatPrice(i.lineTotal)}</span></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
