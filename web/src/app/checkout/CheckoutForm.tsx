'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCart } from '@/lib/cart';
import { formatPrice } from '@/lib/format';
import { track } from '@/lib/track';

type Quote = {
  items: { productDocumentId: string; name: string; size: string | null; quantity: number; unitPrice: number; lineTotal: number; image: string | null }[];
  subtotal: number; discount: number; shippingFee: number; total: number; couponCode: string | null; freeShippingThreshold: number;
  paymentMethods: Record<string, boolean>; bankTransferDetails: string;
};

const METHOD_LABELS: Record<string, { title: string; text: string }> = {
  cod: { title: 'Cash on delivery', text: 'Pay in cash when your order arrives.' },
  bank_transfer: { title: 'Bank transfer', text: 'Transfer the total and send us the slip. We ship once payment is confirmed.' },
  payhere: { title: 'Card payment', text: 'Visa, Mastercard and more – securely via PayHere.' },
  mintpay: { title: 'Mintpay', text: 'Pay in 3 interest-free instalments.' },
  koko: { title: 'Koko', text: 'Pay in 3 interest-free instalments.' },
};

const DISTRICTS = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla', 'Moneragala', 'Ratnapura', 'Kegalle'];

export default function CheckoutForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const [mounted, setMounted] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>();
  const [couponMsg, setCouponMsg] = useState('');
  const [method, setMethod] = useState('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [payhere, setPayhere] = useState<{ action: string; fields: Record<string, string> } | null>(null);
  const payForm = useRef<HTMLFormElement>(null);

  useEffect(() => setMounted(true), []);
  const startedRef = useRef(false);
  useEffect(() => {
    if (!mounted || !items.length || startedRef.current) return;
    startedRef.current = true;
    track('checkout_start', { value: items.reduce((n, i) => n + i.price * i.quantity, 0), quantity: items.reduce((n, i) => n + i.quantity, 0) });
  }, [mounted, items]);
  const lines = items.map((i) => ({ documentId: i.documentId, size: i.size, quantity: i.quantity }));
  const linesKey = JSON.stringify(lines);

  const fetchQuote = useCallback(async (code?: string) => {
    const res = await fetch('/api/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: JSON.parse(linesKey), couponCode: code }) });
    const data = await res.json();
    return { ok: res.ok, data };
  }, [linesKey]);

  useEffect(() => {
    if (!mounted || !items.length) return;
    let live = true;
    fetchQuote(appliedCoupon).then(({ ok, data }) => {
      if (!live) return;
      if (ok) { setQuote(data); setQuoteError(''); const first = Object.entries(data.paymentMethods).find(([, on]) => on)?.[0]; if (first && !data.paymentMethods[method]) setMethod(first); }
      else setQuoteError(data?.error || 'Some items in your bag need attention.');
    });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, linesKey, appliedCoupon, fetchQuote]);

  useEffect(() => { if (payhere) payForm.current?.submit(); }, [payhere]);

  async function applyCoupon() {
    if (!coupon.trim()) return;
    const { ok, data } = await fetchQuote(coupon.trim());
    if (ok) { setAppliedCoupon(coupon.trim()); setQuote(data); setCouponMsg(`Code ${data.couponCode} applied.`); }
    else setCouponMsg(data?.error || 'That code is not valid.');
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(''); setSubmitting(true);
    const f = new FormData(e.currentTarget);
    const body = {
      items: lines, couponCode: appliedCoupon, paymentMethod: method, notes: f.get('notes'),
      customer: { firstName: f.get('firstName'), lastName: f.get('lastName'), email: f.get('email'), phone: f.get('phone') },
      shippingAddress: { line1: f.get('line1'), line2: f.get('line2'), city: f.get('city'), district: f.get('district'), postalCode: f.get('postalCode') },
    };
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data?.error || 'We could not place your order. Please try again.'); setSubmitting(false); return; }
    sessionStorage.setItem('jr-last-order', JSON.stringify({ ...data, email: body.customer.email }));
    clear();
    if (data.payment?.type === 'payhere') { setPayhere(data.payment); return; }
    router.push(`/checkout/success?order=${encodeURIComponent(data.orderNumber)}`);
  }

  if (!mounted) return <div className="container-x min-h-[60vh] py-16" />;
  if (!items.length && !payhere) {
    return (
      <div className="container-x flex min-h-[50vh] flex-col items-center justify-center gap-6 py-16 text-center">
        <h1 className="h-display text-2xl">Checkout</h1>
        {sp.get('cancelled') && <p className="text-sm text-danger">Your card payment for order {sp.get('cancelled')} was cancelled. Please contact us if you need help.</p>}
        <p className="text-mute">Your bag is empty.</p>
        <Link href="/collections/new-arrivals" className="btn-outline">Shop new arrivals</Link>
      </div>
    );
  }
  const enabled = quote ? Object.entries(quote.paymentMethods).filter(([, on]) => on).map(([k]) => k) : [];

  return (
    <div className="container-x py-12 md:py-16">
      <h1 className="h-display mb-10 text-center text-2xl">Checkout</h1>
      {payhere && (
        <form ref={payForm} method="POST" action={payhere.action} className="text-center">
          {Object.entries(payhere.fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <p className="mb-4 text-mute">Taking you to secure card payment…</p>
          <button className="btn-gold">Continue to payment</button>
        </form>
      )}
      {!payhere && (
        <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[1fr_420px]">
          <div className="space-y-10">
            <section>
              <h2 className="h-display mb-5 text-sm">Contact</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" className="field" /></div>
                <div><label className="label" htmlFor="phone">Mobile number</label><input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="07X XXX XXXX" className="field" /></div>
              </div>
            </section>
            <section>
              <h2 className="h-display mb-5 text-sm">Delivery</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="firstName">First name</label><input id="firstName" name="firstName" required autoComplete="given-name" className="field" /></div>
                <div><label className="label" htmlFor="lastName">Last name</label><input id="lastName" name="lastName" autoComplete="family-name" className="field" /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="line1">Address</label><input id="line1" name="line1" required autoComplete="address-line1" className="field" /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="line2">Apartment, suite, etc. (optional)</label><input id="line2" name="line2" autoComplete="address-line2" className="field" /></div>
                <div><label className="label" htmlFor="city">City</label><input id="city" name="city" required autoComplete="address-level2" className="field" /></div>
                <div>
                  <label className="label" htmlFor="district">District</label>
                  <select id="district" name="district" className="field" defaultValue="Colombo">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
                </div>
                <div><label className="label" htmlFor="postalCode">Postal code (optional)</label><input id="postalCode" name="postalCode" autoComplete="postal-code" className="field" /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="notes">Order note (optional)</label><textarea id="notes" name="notes" rows={3} className="field" /></div>
              </div>
            </section>
            <section>
              <h2 className="h-display mb-5 text-sm">Payment</h2>
              <div className="divide-y divide-line border border-line">
                {enabled.map((m) => (
                  <label key={m} className={`flex cursor-pointer gap-4 p-5 transition-colors ${method === m ? 'bg-panel' : ''}`}>
                    <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="mt-1 accent-[var(--color-gold)]" />
                    <span>
                      <span className="block text-[13px] uppercase tracking-[var(--tracking-wide2)]">{METHOD_LABELS[m]?.title || m}</span>
                      <span className="mt-1 block text-sm text-mute">{METHOD_LABELS[m]?.text}</span>
                      {m === 'bank_transfer' && method === m && quote?.bankTransferDetails && <span className="mt-3 block whitespace-pre-line border-l-2 border-gold pl-3 text-sm text-ivory/80">{quote.bankTransferDetails}</span>}
                    </span>
                  </label>
                ))}
                {!enabled.length && <p className="p-5 text-sm text-mute">Loading payment options…</p>}
              </div>
            </section>
          </div>

          <aside className="h-fit space-y-5 border border-line bg-coal p-6 lg:sticky lg:top-32">
            <h2 className="h-display text-sm">Order summary</h2>
            <ul className="space-y-4">
              {items.map((i) => (
                <li key={i.key} className="flex items-center gap-4">
                  <div className="relative aspect-[3/4] w-14 shrink-0 bg-panel">
                    {i.image && <Image src={i.image} alt={i.name} fill sizes="56px" className="object-cover" />}
                    <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-brand text-[10px] font-semibold text-ink">{i.quantity}</span>
                  </div>
                  <div className="flex-1 text-sm"><p>{i.name}</p>{i.size && <p className="text-xs text-mute">{i.size}</p>}</div>
                  <p className="text-sm">{formatPrice(i.price * i.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <label htmlFor="coupon" className="sr-only">Discount code</label>
              <input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Discount code" className="field" />
              <button type="button" onClick={applyCoupon} className="btn-ghost shrink-0 px-5">Apply</button>
            </div>
            {couponMsg && <p className="text-xs text-gold" role="status">{couponMsg}</p>}
            {quoteError && <p className="text-sm text-danger" role="alert">{quoteError} <Link href="/cart" className="underline">Edit bag</Link></p>}
            {quote && (
              <dl className="space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd>{formatPrice(quote.subtotal)}</dd></div>
                {quote.discount > 0 && <div className="flex justify-between"><dt className="text-mute">Discount ({quote.couponCode})</dt><dd className="text-gold">− {formatPrice(quote.discount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-mute">Delivery</dt><dd>{quote.shippingFee === 0 ? 'Free' : formatPrice(quote.shippingFee)}</dd></div>
                <div className="flex justify-between border-t border-line pt-3 text-base"><dt className="uppercase tracking-[var(--tracking-wide2)]">Total</dt><dd className="text-gold">{formatPrice(quote.total)}</dd></div>
              </dl>
            )}
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <button className="btn-gold w-full py-4" disabled={submitting || !quote || !!quoteError}>
              {submitting ? 'Placing order…' : method === 'payhere' ? 'Pay now' : 'Place order'}
            </button>
            <p className="text-center text-xs text-mute">By placing your order you agree to our <Link href="/pages/terms-conditions" className="underline">terms</Link>.</p>
          </aside>
        </form>
      )}
    </div>
  );
}
