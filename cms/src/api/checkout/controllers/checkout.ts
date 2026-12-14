import type { Core } from '@strapi/strapi';
import { CheckoutError } from '../services/checkout';

const svc = (strapi: Core.Strapi) => strapi.service('api::checkout.checkout') as any;

/** Calls from our own Next.js server carry a shared secret header. */
function assertStorefront(ctx: any) {
  const secret = process.env.STOREFRONT_SECRET;
  if (secret && ctx.request.headers['x-storefront-secret'] !== secret) {
    throw new CheckoutError('Forbidden', 403);
  }
}

async function userFromAuthHeader(strapi: Core.Strapi, ctx: any) {
  const auth = ctx.request.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  try {
    const payload: any = await strapi.plugin('users-permissions').service('jwt').verify(token);
    if (!payload?.id) return null;
    return await strapi.db.query('plugin::users-permissions.user').findOne({ where: { id: payload.id, blocked: false } });
  } catch {
    return null;
  }
}

function handle(fn: (ctx: any) => Promise<any>) {
  return async (ctx: any) => {
    try {
      ctx.body = await fn(ctx);
    } catch (err: any) {
      if (err instanceof CheckoutError) {
        ctx.status = err.status;
        ctx.body = { error: { message: err.message, details: err.details ?? null } };
        return;
      }
      strapi.log.error(err);
      ctx.status = 500;
      ctx.body = { error: { message: 'Something went wrong. Please try again.' } };
    }
  };
}

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  quote: handle(async (ctx) => {
    assertStorefront(ctx);
    const { items, couponCode } = ctx.request.body || {};
    const q = await svc(strapi).priceCart(items, couponCode);
    const { coupon, ...rest } = q;
    return rest;
  }),

  create: handle(async (ctx) => {
    assertStorefront(ctx);
    const user = await userFromAuthHeader(strapi, ctx);
    return svc(strapi).createOrder({ ...(ctx.request.body || {}), userId: user?.id });
  }),

  payhereNotify: handle(async (ctx) => svc(strapi).payhereNotify(ctx.request.body)),

  track: handle(async (ctx) => {
    assertStorefront(ctx);
    const { orderNumber, email } = ctx.request.body || {};
    if (!orderNumber || !email) throw new CheckoutError('Enter your order number and email.');
    const o = await strapi.documents('api::order.order').findFirst({
      filters: { orderNumber: String(orderNumber).trim().toUpperCase(), email: { $eqi: String(email).trim() } },
      populate: { items: true, shippingAddress: true },
    });
    if (!o) throw new CheckoutError('We could not find an order with those details.', 404);
    return svc(strapi).publicOrder(o);
  }),

  myOrders: handle(async (ctx) => {
    const user = await userFromAuthHeader(strapi, ctx);
    if (!user) throw new CheckoutError('Please log in.', 401);
    const orders = await strapi.documents('api::order.order').findMany({
      filters: { $or: [{ user: { id: user.id } }, { email: { $eqi: user.email } }] },
      populate: { items: true, shippingAddress: true },
      sort: 'createdAt:desc',
      limit: 50,
    });
    return { user: { username: user.username, email: user.email }, orders: orders.map((o: any) => svc(strapi).publicOrder(o)) };
  }),

  subscribe: handle(async (ctx) => {
    assertStorefront(ctx);
    const email = String(ctx.request.body?.email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) throw new CheckoutError('Please enter a valid email.');
    const uid = 'api::newsletter-subscriber.newsletter-subscriber';
    const exists = await strapi.documents(uid).findFirst({ filters: { email } });
    if (!exists) await strapi.documents(uid).create({ data: { email, source: String(ctx.request.body?.source || 'footer').slice(0, 40) } as any });
    return { ok: true };
  }),
});
