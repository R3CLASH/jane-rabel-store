import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getToken } from '@/lib/auth';
import { strapiPost } from '@/lib/strapi';
import { formatPrice } from '@/lib/format';
import LogoutButton from './LogoutButton';

export const metadata: Metadata = { title: 'My account', robots: { index: false } };

const STATUS: Record<string, string> = { pending: 'Received', confirmed: 'Confirmed', processing: 'Packing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded' };

async function Orders() {
  const jwt = await getToken();
  if (!jwt) redirect('/account/login');
  const { ok, data } = await strapiPost('/account/orders', null, { jwt, method: 'GET' });
  if (!ok) redirect('/account/login');
  const orders: any[] = data.orders || [];
  return (
    <>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow mb-2">Welcome back</p><h1 className="h-display text-2xl">My account</h1><p className="mt-2 text-sm text-mute">{data.user?.email}</p></div>
        <LogoutButton />
      </div>
      <h2 className="h-display mb-5 text-sm">Order history</h2>
      {orders.length === 0 ? (
        <p className="text-mute">You have not placed any orders yet. <Link href="/collections/new-arrivals" className="text-gold underline underline-offset-4">Start shopping</Link></p>
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-coal text-[11px] uppercase tracking-[var(--tracking-wide2)] text-mute">
              <tr><th className="p-4 font-normal">Order</th><th className="p-4 font-normal">Date</th><th className="p-4 font-normal">Items</th><th className="p-4 font-normal">Status</th><th className="p-4 font-normal">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.orderNumber}>
                  <td className="p-4 text-gold">{o.orderNumber}</td>
                  <td className="p-4">{new Date(o.createdAt).toLocaleDateString('en-LK', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td className="p-4 text-mute">{o.items.map((i: any) => `${i.name}${i.size ? ` (${i.size.split(' - ').pop()})` : ''} ×${i.quantity}`).join(', ')}</td>
                  <td className="p-4">{STATUS[o.orderStatus] || o.orderStatus}{o.trackingNumber && <span className="block text-xs text-mute">{o.courier} {o.trackingNumber}</span>}</td>
                  <td className="p-4">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function AccountPage() {
  return <div className="container-x py-16"><Suspense fallback={<div className="h-64 animate-pulse bg-panel" />}><Orders /></Suspense></div>;
}
