import type { Core } from '@strapi/strapi';
import { EVENTS_TABLE, type EventRow } from './store';

/**
 * Store analytics for the admin dashboard.
 * Sales figures come from real orders in the database; traffic figures come from anonymous storefront events.
 *
 * A "sale" is an order that is not cancelled or refunded, and – for card payments – has actually been paid.
 */

export const STORE_TZ = process.env.STORE_TIMEZONE || 'Asia/Colombo';
const DAY = 86400_000;

type Order = {
  id: number; documentId?: string; orderNumber: string; createdAt: string; orderStatus: string; paymentStatus: string; paymentMethod: string;
  firstName?: string; lastName?: string; email?: string; subtotal?: any; discount?: any; shippingFee?: any; total?: any; couponCode?: string | null;
  items?: { productDocumentId?: string; name?: string; slug?: string; size?: string; quantity?: number; lineTotal?: any; unitPrice?: any }[];
  shippingAddress?: { city?: string; district?: string } | null;
};

const num = (v: any) => (v == null || v === '' ? 0 : Number(v) || 0);
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const pct = (a: number, b: number) => (b > 0 ? round((a / b) * 100, 1) : 0);
export const isSale = (o: Order) =>
  !['cancelled', 'refunded'].includes(o.orderStatus) && (o.paymentMethod !== 'payhere' || o.paymentStatus === 'paid');

// ---------- time zone helpers (store time, not server time) ----------
const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: STORE_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short',
});
function zoned(d: Date) {
  const p: Record<string, string> = {};
  for (const x of partsFmt.formatToParts(d)) p[x.type] = x.value;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second, wd: p.weekday };
}
const tzOffset = (d: Date) => { const z = zoned(d); return Date.UTC(z.y, z.m - 1, z.d, z.h, z.mi, z.s) - Math.floor(d.getTime() / 1000) * 1000; };
/** Midnight at the start of a YYYY-MM-DD day in store time, as a real Date. */
function startOfDay(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d));
  return new Date(guess.getTime() - tzOffset(guess));
}
const dayKey = (d: Date) => { const z = zoned(d); return `${z.y}-${String(z.m).padStart(2, '0')}-${String(z.d).padStart(2, '0')}`; };
const monthKey = (d: Date) => dayKey(d).slice(0, 7);
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function parseRange(fromQ?: string, toQ?: string) {
  const ok = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
  const today = dayKey(new Date());
  const to = ok(toQ) ? toQ! : today;
  const from = ok(fromQ) ? fromQ! : dayKey(new Date(startOfDay(to).getTime() - 29 * DAY));
  let start = startOfDay(from <= to ? from : to);
  const end = new Date(startOfDay(from <= to ? to : from).getTime() + DAY - 1);
  if (end.getTime() - start.getTime() > 400 * DAY) start = new Date(end.getTime() - 400 * DAY + 1);
  const len = end.getTime() - start.getTime() + 1;
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - len + 1);
  const days = Math.round(len / DAY);
  return { start, end, prevStart, prevEnd, days, bucket: (days > 92 ? 'month' : 'day') as 'day' | 'month' };
}

// ---------- traffic source classification ----------
const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, 'Google'], [/(^|\.)(facebook|fb)\.(com|me)$|^l\.facebook|^m\.facebook/, 'Facebook'], [/instagram\.com$/, 'Instagram'],
  [/tiktok\.com$/, 'TikTok'], [/(youtube\.com|youtu\.be)$/, 'YouTube'], [/(whatsapp\.com|wa\.me)$/, 'WhatsApp'], [/bing\.com$/, 'Bing'],
  [/(t\.co|twitter\.com|x\.com)$/, 'X / Twitter'], [/pinterest\./, 'Pinterest'], [/(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com)$/, 'AI assistants'],
];
function sourceOf(e: { utm_source: string | null; referrer: string | null }) {
  const u = e.utm_source;
  if (u) {
    for (const [re, name] of SOURCES) if (re.test(u) || u.includes(name.toLowerCase().split(' ')[0])) return name;
    if (u === 'ig') return 'Instagram';
    if (u === 'fb') return 'Facebook';
    return u.charAt(0).toUpperCase() + u.slice(1);
  }
  const r = e.referrer;
  if (!r) return 'Direct';
  for (const [re, name] of SOURCES) if (re.test(r)) return name;
  return r;
}

const top = <T,>(m: Map<string, T>, score: (v: T) => number, n: number) => [...m.entries()].sort((a, b) => score(b[1]) - score(a[1])).slice(0, n);
const inc = (m: Map<string, number>, k: string, by = 1) => m.set(k, (m.get(k) || 0) + by);

async function loadOrders(strapi: Core.Strapi, start: Date, end: Date): Promise<Order[]> {
  return (await strapi.db.query('api::order.order').findMany({
    where: { createdAt: { $gte: start, $lte: end } },
    populate: { items: true, shippingAddress: true },
    orderBy: { createdAt: 'desc' },
  })) as any;
}
async function loadEvents(strapi: Core.Strapi, start: Date, end: Date): Promise<EventRow[]> {
  return strapi.db.connection(EVENTS_TABLE).select('*').where('created_at', '>=', start).andWhere('created_at', '<=', end).orderBy('created_at', 'asc');
}

function kpisFor(orders: Order[], events: EventRow[], priorBuyerEmails: Set<string>) {
  const sales = orders.filter(isSale);
  const revenue = sales.reduce((s, o) => s + num(o.total), 0);
  const items = sales.reduce((s, o) => s + (o.items || []).reduce((a, i) => a + (i.quantity || 0), 0), 0);
  const sessions = new Set(events.map((e) => e.session_id));
  const visitors = new Set(events.map((e) => e.visitor_id));
  const pv = events.filter((e) => e.type === 'pageview');
  const cartS = new Set(events.filter((e) => e.type === 'add_to_cart').map((e) => e.session_id));
  const coS = new Set(events.filter((e) => e.type === 'checkout_start').map((e) => e.session_id));
  const buyS = new Set(events.filter((e) => e.type === 'purchase').map((e) => e.session_id));
  // first-time vs returning buyers
  const seen = new Set(priorBuyerEmails);
  let firstTime = 0, returning = 0;
  const buyers = new Set<string>();
  for (const o of [...sales].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const em = (o.email || '').toLowerCase();
    if (!em || buyers.has(em)) continue;
    buyers.add(em);
    if (seen.has(em)) returning++; else firstTime++;
    seen.add(em);
  }
  const cancelled = orders.filter((o) => ['cancelled', 'refunded'].includes(o.orderStatus));
  return {
    revenue: round(revenue), orders: sales.length, aov: sales.length ? round(revenue / sales.length) : 0, itemsSold: items,
    discounts: round(sales.reduce((s, o) => s + num(o.discount), 0)), deliveryFees: round(sales.reduce((s, o) => s + num(o.shippingFee), 0)),
    visitors: visitors.size, sessions: sessions.size, pageviews: pv.length,
    pagesPerSession: sessions.size ? round(pv.length / sessions.size, 1) : 0,
    conversionRate: Math.min(100, pct(sales.length, sessions.size)),
    addToCartRate: pct(cartS.size, sessions.size),
    cartAbandonment: cartS.size ? pct([...cartS].filter((s) => !coS.has(s)).length, cartS.size) : 0,
    checkoutAbandonment: coS.size ? pct([...coS].filter((s) => !buyS.has(s)).length, coS.size) : 0,
    customers: buyers.size, firstTimeCustomers: firstTime, returningCustomers: returning,
    cancelledOrders: cancelled.length, cancelledValue: round(cancelled.reduce((s, o) => s + num(o.total), 0)),
    awaitingPayment: orders.filter((o) => o.paymentMethod === 'payhere' && o.paymentStatus === 'pending' && !['cancelled', 'refunded'].includes(o.orderStatus)).length,
    toFulfil: orders.filter((o) => isSale(o) && ['pending', 'confirmed', 'processing'].includes(o.orderStatus)).length,
  };
}

export async function buildSummary(strapi: Core.Strapi, q: { from?: string; to?: string }) {
  const r = parseRange(q.from, q.to);
  const [orders, prevOrders, events, prevEvents] = await Promise.all([
    loadOrders(strapi, r.start, r.end), loadOrders(strapi, r.prevStart, r.prevEnd),
    loadEvents(strapi, r.start, r.end), loadEvents(strapi, r.prevStart, r.prevEnd),
  ]);
  const priorAll: any[] = await strapi.db.query('api::order.order').findMany({ select: ['email', 'orderStatus', 'paymentMethod', 'paymentStatus', 'createdAt'], where: { createdAt: { $lt: r.start } } });
  const priorEmails = new Set(priorAll.filter(isSale as any).map((o) => String(o.email || '').toLowerCase()));
  const priorPrevEmails = new Set(priorAll.filter((o) => isSale(o) && new Date(o.createdAt) < r.prevStart).map((o) => String(o.email || '').toLowerCase()));
  const registered = await strapi.db.query('plugin::users-permissions.user').count({ where: { createdAt: { $gte: r.start, $lte: r.end } } });
  const prevRegistered = await strapi.db.query('plugin::users-permissions.user').count({ where: { createdAt: { $gte: r.prevStart, $lte: r.prevEnd } } });
  const kpis = { ...kpisFor(orders, events, priorEmails), newAccounts: registered };
  const prev = { ...kpisFor(prevOrders, prevEvents, priorPrevEmails), newAccounts: prevRegistered };
  const sales = orders.filter(isSale);

  // ---------- products ----------
  const products: any[] = await strapi.documents('api::product.product').findMany({
    status: 'published', limit: 5000,
    fields: ['name', 'slug', 'price', 'compareAtPrice', 'productType', 'trackInventory', 'stock'],
    populate: { images: { fields: ['url', 'formats'] }, categories: { fields: ['name', 'slug'] }, variants: true },
  } as any);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const byDoc = new Map(products.map((p) => [p.documentId, p]));
  const thumb = (p: any) => { const im = p?.images?.[0]; return im ? im.formats?.thumbnail?.url || im.url : null; };
  type PStat = { slug: string; documentId: string | null; name: string; image: string | null; views: number; viewers: Set<string>; adds: number; addSessions: Set<string>; units: number; revenue: number; orders: number };
  const pstats = new Map<string, PStat>();
  const P = (slug: string, name?: string) => {
    if (!pstats.has(slug)) { const p = bySlug.get(slug); pstats.set(slug, { slug, documentId: p?.documentId || null, name: p?.name || name || slug, image: thumb(p), views: 0, viewers: new Set(), adds: 0, addSessions: new Set(), units: 0, revenue: 0, orders: 0 }); }
    return pstats.get(slug)!;
  };
  for (const e of events) {
    if (e.type === 'pageview' && e.product_slug) { const s = P(e.product_slug); s.views++; s.viewers.add(e.visitor_id); }
    if (e.type === 'add_to_cart' && e.product_slug) { const s = P(e.product_slug); s.adds += e.quantity || 1; s.addSessions.add(e.session_id); }
  }
  const catSales = new Map<string, { units: number; revenue: number }>();
  for (const o of sales) {
    const seenInOrder = new Set<string>();
    for (const it of o.items || []) {
      const p = (it.productDocumentId && byDoc.get(it.productDocumentId)) || (it.slug && bySlug.get(it.slug));
      const slug = p?.slug || it.slug || it.name || 'unknown';
      const s = P(slug, it.name);
      s.units += it.quantity || 0; s.revenue += num(it.lineTotal) || num(it.unitPrice) * (it.quantity || 0);
      if (!seenInOrder.has(slug)) { s.orders++; seenInOrder.add(slug); }
      const cats = p?.categories?.length ? p.categories : [{ name: 'Uncategorised' }];
      // count each line once, under its first (main) category
      const c = cats[0].name;
      const cur = catSales.get(c) || { units: 0, revenue: 0 };
      cur.units += it.quantity || 0; cur.revenue += num(it.lineTotal) || num(it.unitPrice) * (it.quantity || 0);
      catSales.set(c, cur);
    }
  }
  const prow = (s: PStat) => ({
    slug: s.slug, documentId: s.documentId, name: s.name, image: s.image, views: s.views, viewers: s.viewers.size, addToCart: s.adds, unitsSold: s.units, orders: s.orders,
    revenue: round(s.revenue), viewToBuy: s.viewers.size ? Math.min(100, pct(s.orders, s.viewers.size)) : null,
  });
  const allP = [...pstats.values()];
  const productBlock = {
    mostViewed: allP.filter((s) => s.views).sort((a, b) => b.views - a.views).slice(0, 15).map(prow),
    bestSellers: allP.filter((s) => s.units).sort((a, b) => b.revenue - a.revenue || b.units - a.units).slice(0, 15).map(prow),
    mostAdded: allP.filter((s) => s.adds).sort((a, b) => b.adds - a.adds).slice(0, 15).map(prow),
    viewedNotBought: allP.filter((s) => s.viewers.size >= 3 && s.orders === 0).sort((a, b) => b.viewers.size - a.viewers.size).slice(0, 10).map(prow),
    neverViewed: products.filter((p) => !pstats.get(p.slug)?.views).slice(0, 20).map((p) => ({ slug: p.slug, documentId: p.documentId, name: p.name, image: thumb(p) })),
  };
  const categories = [...catSales.entries()].map(([name, v]) => ({ name, units: v.units, revenue: round(v.revenue) })).sort((a, b) => b.revenue - a.revenue);

  // ---------- time series ----------
  const series = new Map<string, { key: string; revenue: number; orders: number; visitors: Set<string>; pageviews: number; sessions: Set<string> }>();
  const keyOf = (d: Date) => (r.bucket === 'month' ? monthKey(d) : dayKey(d));
  for (let t = r.start.getTime(); t <= r.end.getTime(); t += r.bucket === 'month' ? 27 * DAY : DAY) {
    const k = keyOf(new Date(t + 12 * 3600_000));
    if (!series.has(k)) series.set(k, { key: k, revenue: 0, orders: 0, visitors: new Set(), pageviews: 0, sessions: new Set() });
  }
  const S = (d: Date) => { const k = keyOf(d); if (!series.has(k)) series.set(k, { key: k, revenue: 0, orders: 0, visitors: new Set(), pageviews: 0, sessions: new Set() }); return series.get(k)!; };
  for (const o of sales) { const s = S(new Date(o.createdAt)); s.revenue += num(o.total); s.orders++; }
  for (const e of events) { const s = S(new Date(e.created_at)); s.visitors.add(e.visitor_id); s.sessions.add(e.session_id); if (e.type === 'pageview') s.pageviews++; }
  const seriesOut = [...series.values()].sort((a, b) => a.key.localeCompare(b.key)).map((s) => ({ key: s.key, revenue: round(s.revenue), orders: s.orders, visitors: s.visitors.size, sessions: s.sessions.size, pageviews: s.pageviews }));

  // ---------- funnel ----------
  const sess = (pred: (e: EventRow) => boolean) => new Set(events.filter(pred).map((e) => e.session_id)).size;
  const funnel = [
    { step: 'Visited the store', sessions: kpis.sessions },
    { step: 'Viewed a product', sessions: sess((e) => e.type === 'pageview' && !!e.product_slug) },
    { step: 'Added to bag', sessions: sess((e) => e.type === 'add_to_cart') },
    { step: 'Started checkout', sessions: sess((e) => e.type === 'checkout_start') },
    { step: 'Placed an order', sessions: Math.max(sess((e) => e.type === 'purchase'), 0) },
  ];

  // ---------- orders breakdowns ----------
  const count = (list: Order[], f: (o: Order) => string | undefined | null) => {
    const m = new Map<string, { count: number; value: number }>();
    for (const o of list) { const k = f(o) || 'Not set'; const c = m.get(k) || { count: 0, value: 0 }; c.count++; c.value += num(o.total); m.set(k, c); }
    return [...m.entries()].map(([k, v]) => ({ key: k, count: v.count, value: round(v.value) })).sort((a, b) => b.count - a.count);
  };
  const byHour = Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: 0, sessions: 0 }));
  const byWeekday = WD.map((d) => ({ day: d, orders: 0, revenue: 0, sessions: 0 }));
  const wdIndex = (d: Date) => WD.indexOf(zoned(d).wd);
  for (const o of sales) { const d = new Date(o.createdAt); byHour[zoned(d).h].orders++; const w = byWeekday[wdIndex(d)]; if (w) { w.orders++; w.revenue = round(w.revenue + num(o.total)); } }
  const firstEvent = new Map<string, EventRow>();
  for (const e of events) if (!firstEvent.has(e.session_id)) firstEvent.set(e.session_id, e);
  for (const e of firstEvent.values()) { const d = new Date(e.created_at); byHour[zoned(d).h].sessions++; const w = byWeekday[wdIndex(d)]; if (w) w.sessions++; }
  const couponMap = new Map<string, { uses: number; discount: number; revenue: number }>();
  for (const o of sales) if (o.couponCode) { const c = couponMap.get(o.couponCode.toUpperCase()) || { uses: 0, discount: 0, revenue: 0 }; c.uses++; c.discount += num(o.discount); c.revenue += num(o.total); couponMap.set(o.couponCode.toUpperCase(), c); }
  const PAY: Record<string, string> = { cod: 'Cash on delivery', bank_transfer: 'Bank transfer', payhere: 'Card (PayHere)', mintpay: 'Mintpay', koko: 'Koko' };

  // ---------- traffic ----------
  const srcSessions = new Map<string, number>();
  const sessionSource = new Map<string, string>();
  for (const [sid, e] of firstEvent) { const s = sourceOf(e); sessionSource.set(sid, s); inc(srcSessions, s); }
  const orderByNumber = new Map(sales.map((o) => [o.orderNumber, o]));
  const srcOrders = new Map<string, { orders: number; revenue: number }>();
  for (const e of events) if (e.type === 'purchase' && e.query && orderByNumber.has(e.query)) {
    const s = sessionSource.get(e.session_id) || 'Direct'; const c = srcOrders.get(s) || { orders: 0, revenue: 0 };
    c.orders++; c.revenue += num(orderByNumber.get(e.query)!.total); srcOrders.set(s, c); orderByNumber.delete(e.query);
  }
  const sources = top(srcSessions, (v) => v, 15).map(([source, sessions]) => ({ source, sessions, share: pct(sessions, kpis.sessions), orders: srcOrders.get(source)?.orders || 0, revenue: round(srcOrders.get(source)?.revenue || 0) }));
  const pages = new Map<string, { views: number; visitors: Set<string> }>();
  const deviceMap = new Map<string, Set<string>>();
  const campaigns = new Map<string, Set<string>>();
  const searches = new Map<string, { count: number; results: number; zero: number }>();
  for (const e of events) {
    if (e.type === 'pageview' && e.path) {
      const path = e.path.split('?')[0];
      const p = pages.get(path) || { views: 0, visitors: new Set() }; p.views++; p.visitors.add(e.visitor_id); pages.set(path, p);
    }
    if (e.device) { const s = deviceMap.get(e.device) || new Set(); s.add(e.session_id); deviceMap.set(e.device, s); }
    if (e.utm_campaign || e.utm_source) { const k = [e.utm_source || '—', e.utm_medium || '—', e.utm_campaign || '—'].join(' / '); const s = campaigns.get(k) || new Set(); s.add(e.session_id); campaigns.set(k, s); }
    if (e.type === 'search' && e.query) { const s = searches.get(e.query) || { count: 0, results: 0, zero: 0 }; s.count++; s.results += e.results || 0; if (!e.results) s.zero++; searches.set(e.query, s); }
  }
  const pageName = (path: string) => {
    if (path === '/') return 'Homepage';
    const pm = path.match(/^\/products\/([^/]+)/); if (pm) return bySlug.get(pm[1])?.name || pm[1];
    const title = (x: string) => x.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const cm = path.match(/^\/collections\/([^/]+)/); if (cm) return `Collection: ${title(cm[1])}`;
    const gm = path.match(/^\/pages\/([^/]+)/); if (gm) return `Page: ${title(gm[1])}`;
    const fixed: Record<string, string> = { '/cart': 'Bag', '/checkout': 'Checkout', '/checkout/success': 'Order confirmed', '/search': 'Search', '/track-order': 'Track order', '/account': 'My account', '/account/login': 'Log in', '/account/register': 'Create account' };
    return fixed[path] || path;
  };
  const now = Date.now();
  const liveVisitors = new Set((await strapi.db.connection(EVENTS_TABLE).select('visitor_id').where('created_at', '>=', new Date(now - 5 * 60_000))).map((x: any) => x.visitor_id)).size;

  // ---------- customers ----------
  const cust = new Map<string, { name: string; email: string; orders: number; spent: number; last: string }>();
  for (const o of sales) {
    const em = (o.email || '').toLowerCase(); if (!em) continue;
    const c = cust.get(em) || { name: [o.firstName, o.lastName].filter(Boolean).join(' '), email: em, orders: 0, spent: 0, last: o.createdAt };
    c.orders++; c.spent += num(o.total); if (o.createdAt > c.last) c.last = o.createdAt; cust.set(em, c);
  }

  // ---------- inventory (right now) ----------
  const lowStock: any[] = [], outOfStock: any[] = [];
  let units = 0, stockValue = 0;
  for (const p of products) {
    if (p.productType === 'gift_voucher' || p.trackInventory === false) continue;
    const rows = p.variants?.length ? p.variants.map((v: any) => ({ size: v.size, stock: v.stock ?? 0 })) : [{ size: '—', stock: p.stock ?? 0 }];
    for (const v of rows) {
      units += Math.max(0, v.stock); stockValue += Math.max(0, v.stock) * num(p.price);
      const row = { name: p.name, slug: p.slug, documentId: p.documentId, size: v.size, stock: v.stock, image: thumb(p), soldInRange: 0 };
      if (v.stock <= 0) outOfStock.push(row); else if (v.stock <= 2) lowStock.push(row);
    }
  }
  const soldBySize = new Map<string, number>();
  for (const o of sales) for (const it of o.items || []) inc(soldBySize, `${it.slug}|${it.size}`, it.quantity || 0);
  for (const row of [...lowStock, ...outOfStock]) row.soldInRange = soldBySize.get(`${row.slug}|${row.size}`) || 0;
  lowStock.sort((a, b) => a.stock - b.stock || b.soldInRange - a.soldInRange);
  outOfStock.sort((a, b) => b.soldInRange - a.soldInRange);

  const orderRow = (o: Order) => ({
    documentId: o.documentId, orderNumber: o.orderNumber, createdAt: o.createdAt, customer: [o.firstName, o.lastName].filter(Boolean).join(' '), email: o.email,
    total: round(num(o.total)), subtotal: round(num(o.subtotal)), discount: round(num(o.discount)), delivery: round(num(o.shippingFee)),
    couponCode: o.couponCode || '', status: o.orderStatus, payment: PAY[o.paymentMethod] || o.paymentMethod, paymentStatus: o.paymentStatus,
    district: o.shippingAddress?.district || '', city: o.shippingAddress?.city || '',
    items: (o.items || []).reduce((s, i) => s + (i.quantity || 0), 0), counted: isSale(o),
  });

  return {
    range: { from: dayKey(r.start), to: dayKey(r.end), prevFrom: dayKey(r.prevStart), prevTo: dayKey(r.prevEnd), days: r.days, bucket: r.bucket, timezone: STORE_TZ, generatedAt: new Date().toISOString() },
    kpis, prev,
    series: seriesOut,
    funnel,
    products: productBlock,
    categories,
    orders: {
      byStatus: count(orders, (o) => o.orderStatus),
      byPayment: count(sales, (o) => PAY[o.paymentMethod] || o.paymentMethod),
      byDistrict: count(sales, (o) => o.shippingAddress?.district).slice(0, 15),
      byHour, byWeekday,
      coupons: [...couponMap.entries()].map(([code, v]) => ({ code, uses: v.uses, discount: round(v.discount), revenue: round(v.revenue) })).sort((a, b) => b.uses - a.uses),
      recent: orders.slice(0, 10).map(orderRow),
      all: orders.slice(0, 5000).map(orderRow),
    },
    customers: {
      top: [...cust.values()].sort((a, b) => b.spent - a.spent).slice(0, 10).map((c) => ({ ...c, spent: round(c.spent) })),
      repeatRate: kpis.customers ? pct([...cust.values()].filter((c) => c.orders > 1 || priorEmails.has(c.email)).length, kpis.customers) : 0,
    },
    traffic: {
      liveVisitors,
      sources,
      pages: top(pages, (v) => v.views, 20).map(([path, v]) => ({ path, name: pageName(path), views: v.views, visitors: v.visitors.size })),
      devices: [...deviceMap.entries()].map(([device, s]) => ({ device, sessions: s.size, share: pct(s.size, kpis.sessions) })).sort((a, b) => b.sessions - a.sessions),
      campaigns: top(campaigns, (s) => s.size, 15).map(([k, s]) => ({ campaign: k, sessions: s.size })),
      searches: top(searches, (v) => v.count, 15).map(([query, v]) => ({ query, count: v.count, avgResults: round(v.results / v.count, 1) })),
      zeroResults: top(new Map([...searches.entries()].filter(([, v]) => v.zero > 0)), (v) => v.zero, 15).map(([query, v]) => ({ query, count: v.zero })),
    },
    inventory: { units, stockValue: round(stockValue), lowStock: lowStock.slice(0, 30), outOfStock: outOfStock.slice(0, 30), lowCount: lowStock.length, outCount: outOfStock.length },
  };
}
