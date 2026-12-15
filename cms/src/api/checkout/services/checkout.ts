import crypto from 'node:crypto';
import type { Core } from '@strapi/strapi';

const PRODUCT = 'api::product.product';
const ORDER = 'api::order.order';
const COUPON = 'api::coupon.coupon';
const GLOBAL = 'api::global.global';

export type CartLine = { documentId: string; size?: string | null; quantity: number };

export class CheckoutError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const money = (n: number) => Math.round(n * 100) / 100;
const md5 = (s: string) => crypto.createHash('md5').update(s).digest('hex').toUpperCase();

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async settings() {
    const g: any = (await strapi.documents(GLOBAL).findFirst({})) || {};
    return {
      shippingFee: Number(g.shippingFee ?? 450),
      freeShippingThreshold: Number(g.freeShippingThreshold ?? 12000),
      currency: g.currencyCode || 'LKR',
      methods: {
        cod: g.enableCod ?? true,
        bank_transfer: g.enableBankTransfer ?? true,
        payhere: (g.enablePayhere ?? true) && !!process.env.PAYHERE_MERCHANT_ID,
        mintpay: !!g.enableMintpay,
        koko: !!g.enableKoko,
      } as Record<string, boolean>,
      bankTransferDetails: g.bankTransferDetails || '',
    };
  },

  /** Validate a cart against live prices and stock. */
  async priceCart(lines: CartLine[], couponCode?: string) {
    if (!Array.isArray(lines) || lines.length === 0) throw new CheckoutError('Your bag is empty.');
    if (lines.length > 50) throw new CheckoutError('Too many items in the bag.');

    // Merge repeated product + size lines so stock and quantity limits apply to the total, not to each line.
    const merged = new Map<string, CartLine>();
    for (const l of lines) {
      const key = `${String(l?.documentId)}|${l?.size ?? ''}`;
      const prev = merged.get(key);
      merged.set(key, prev ? { ...prev, quantity: Number(prev.quantity) + Number(l.quantity) } : l);
    }
    lines = [...merged.values()];

    const ids = [...new Set(lines.map((l) => String(l.documentId)))];
    const products: any[] = await strapi.documents(PRODUCT).findMany({
      filters: { documentId: { $in: ids } },
      status: 'published',
      populate: { images: true, variants: true },
      limit: 100,
    });
    const byId = new Map(products.map((p) => [p.documentId, p]));

    const problems: string[] = [];
    const items = lines.map((line) => {
      const qty = Math.floor(Number(line.quantity));
      const p = byId.get(String(line.documentId));
      if (!p) { problems.push('A product in your bag is no longer available.'); return null; }
      if (!Number.isFinite(qty) || qty < 1 || qty > 20) { problems.push(`Invalid quantity for ${p.name}.`); return null; }

      let unitPrice = Number(p.price);
      let available = p.trackInventory ? Number(p.stock ?? 0) : Infinity;
      let variant: any = null;
      if (Array.isArray(p.variants) && p.variants.length) {
        variant = p.variants.find((v: any) => v.size === line.size);
        if (!variant) { problems.push(`Please choose a size for ${p.name}.`); return null; }
        if (variant.priceOverride != null) unitPrice = Number(variant.priceOverride);
        available = p.trackInventory ? Number(variant.stock ?? 0) : Infinity;
      }
      if (qty > available) {
        problems.push(available <= 0
          ? `${p.name}${variant ? ` (${variant.size})` : ''} is sold out.`
          : `Only ${available} left of ${p.name}${variant ? ` (${variant.size})` : ''}.`);
        return null;
      }
      const image = p.images?.find((m: any) => m.mime?.startsWith('image'))?.url ?? null;
      return {
        productDocumentId: p.documentId, name: p.name, slug: p.slug,
        size: variant?.size ?? null, color: variant?.color ?? p.color ?? null,
        sku: variant?.sku ?? p.sku ?? null, image,
        unitPrice: money(unitPrice), quantity: qty, lineTotal: money(unitPrice * qty),
      };
    });
    if (problems.length) throw new CheckoutError(problems[0], 409, { problems });

    const validItems = items.filter(Boolean) as NonNullable<(typeof items)[number]>[];
    const subtotal = money(validItems.reduce((s, i) => s + i.lineTotal, 0));
    const cfg = await this.settings();

    let discount = 0;
    let coupon: any = null;
    if (couponCode) {
      coupon = await this.findCoupon(couponCode, subtotal);
      discount = coupon.discountType === 'percentage'
        ? money((subtotal * Number(coupon.value)) / 100)
        : money(Math.min(Number(coupon.value), subtotal));
    }
    const afterDiscount = money(subtotal - discount);
    const shippingFee = afterDiscount >= cfg.freeShippingThreshold ? 0 : cfg.shippingFee;
    return {
      items: validItems, subtotal, discount, shippingFee,
      total: money(afterDiscount + shippingFee),
      couponCode: coupon?.code ?? null, coupon,
      currency: cfg.currency, freeShippingThreshold: cfg.freeShippingThreshold,
      paymentMethods: cfg.methods, bankTransferDetails: cfg.bankTransferDetails,
    };
  },

  async findCoupon(code: string, subtotal: number) {
    const coupon: any = await strapi.documents(COUPON).findFirst({
      filters: { code: { $eqi: String(code).trim() }, active: true },
    });
    const now = new Date();
    if (!coupon) throw new CheckoutError('That code is not valid.');
    if (coupon.startsAt && new Date(coupon.startsAt) > now) throw new CheckoutError('That code is not active yet.');
    if (coupon.expiresAt && new Date(coupon.expiresAt) < now) throw new CheckoutError('That code has expired.');
    if (coupon.maxUses != null && Number(coupon.usedCount ?? 0) >= coupon.maxUses) throw new CheckoutError('That code has been fully redeemed.');
    if (subtotal < Number(coupon.minSubtotal ?? 0)) throw new CheckoutError(`Spend Rs ${Number(coupon.minSubtotal).toLocaleString('en-LK')} to use this code.`);
    return coupon;
  },

  async nextOrderNumber() {
    const d = new Date();
    const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    for (let i = 0; i < 5; i++) {
      const candidate = `JR-${stamp}-${crypto.randomInt(1000, 9999)}`;
      const exists = await strapi.documents(ORDER).findFirst({ filters: { orderNumber: candidate } });
      if (!exists) return candidate;
    }
    return `JR-${stamp}-${Date.now().toString().slice(-6)}`;
  },

  /** Move stock up (+1) or down (-1) for every line of an order. */
  async adjustStock(items: any[], direction: 1 | -1) {
    for (const item of items) {
      if (!item.productDocumentId) continue;
      const p: any = await strapi.documents(PRODUCT).findOne({
        documentId: item.productDocumentId, status: 'published', populate: { variants: true },
      });
      if (!p || !p.trackInventory) continue;
      const data: any = {};
      if (p.variants?.length) {
        data.variants = p.variants.map(({ id, ...v }: any) =>
          v.size === item.size ? { ...v, stock: Math.max(0, Number(v.stock ?? 0) + direction * item.quantity) } : v);
      } else {
        data.stock = Math.max(0, Number(p.stock ?? 0) + direction * item.quantity);
      }
      // Update the draft and re-publish so the live product shows the new stock.
      await strapi.documents(PRODUCT).update({ documentId: p.documentId, data });
      await strapi.documents(PRODUCT).publish({ documentId: p.documentId });
    }
  },

  async createOrder(input: any) {
    const { items, customer = {}, shippingAddress = {}, paymentMethod = 'cod', couponCode, notes, userId } = input || {};
    const required = ['firstName', 'email', 'phone'];
    for (const k of required) if (!customer[k] || !String(customer[k]).trim()) throw new CheckoutError('Please fill in your contact details.');
    if (!/^\S+@\S+\.\S+$/.test(customer.email)) throw new CheckoutError('Please enter a valid email.');
    if (!shippingAddress.line1 || !shippingAddress.city) throw new CheckoutError('Please fill in your delivery address.');

    const quote = await this.priceCart(items, couponCode);
    if (!quote.paymentMethods[paymentMethod]) throw new CheckoutError('That payment method is not available.');

    const orderNumber = await this.nextOrderNumber();
    const clean = (v: any, max = 200) => (v == null ? undefined : String(v).trim().slice(0, max));
    const order: any = await strapi.documents(ORDER).create({
      data: {
        orderNumber,
        orderStatus: 'pending',
        paymentStatus: paymentMethod === 'cod' || paymentMethod === 'bank_transfer' ? 'unpaid' : 'pending',
        paymentMethod,
        firstName: clean(customer.firstName, 80), lastName: clean(customer.lastName, 80),
        email: clean(customer.email, 120)!.toLowerCase(), phone: clean(customer.phone, 30),
        shippingAddress: {
          line1: clean(shippingAddress.line1), line2: clean(shippingAddress.line2),
          city: clean(shippingAddress.city, 80), district: clean(shippingAddress.district, 80),
          postalCode: clean(shippingAddress.postalCode, 20), country: 'Sri Lanka',
        },
        items: quote.items,
        subtotal: quote.subtotal, discount: quote.discount, shippingFee: quote.shippingFee, total: quote.total,
        currency: quote.currency, couponCode: quote.couponCode, customerNote: clean(notes, 1000),
        ...(userId ? { user: userId } : {}),
      } as any,
    });

    await this.adjustStock(quote.items, -1);
    if (quote.coupon) {
      await strapi.documents(COUPON).update({
        documentId: quote.coupon.documentId, data: { usedCount: Number(quote.coupon.usedCount ?? 0) + 1 } as any,
      });
    }

    let payment: any = null;
    if (paymentMethod === 'payhere') payment = this.payhereParams(order, quote);
    if (paymentMethod === 'bank_transfer') payment = { type: 'bank_transfer', details: quote.bankTransferDetails };

    return { orderNumber, total: quote.total, currency: quote.currency, paymentMethod, payment };
  },

  payhereParams(order: any, quote: any) {
    const merchantId = process.env.PAYHERE_MERCHANT_ID!;
    const secret = process.env.PAYHERE_MERCHANT_SECRET!;
    const amount = Number(quote.total).toFixed(2);
    const front = process.env.FRONTEND_URL || 'http://localhost:3000';
    const publicUrl = process.env.PUBLIC_URL || 'http://localhost:1337';
    return {
      type: 'payhere',
      action: process.env.PAYHERE_SANDBOX === 'false' ? 'https://www.payhere.lk/pay/checkout' : 'https://sandbox.payhere.lk/pay/checkout',
      fields: {
        merchant_id: merchantId,
        return_url: `${front}/checkout/success?order=${order.orderNumber}`,
        cancel_url: `${front}/checkout?cancelled=${order.orderNumber}`,
        notify_url: `${publicUrl}/api/payments/payhere/notify`,
        order_id: order.orderNumber,
        items: quote.items.map((i: any) => `${i.name}${i.size ? ` (${i.size})` : ''} x${i.quantity}`).join(', ').slice(0, 250),
        currency: quote.currency,
        amount,
        first_name: order.firstName, last_name: order.lastName || '-',
        email: order.email, phone: order.phone,
        address: order.shippingAddress?.line1 || '', city: order.shippingAddress?.city || '', country: 'Sri Lanka',
        hash: md5(merchantId + order.orderNumber + amount + quote.currency + md5(secret)),
      },
    };
  },

  async payhereNotify(body: any) {
    const { merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig, payment_id } = body || {};
    const secret = process.env.PAYHERE_MERCHANT_SECRET || '';
    const expected = md5(`${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${md5(secret)}`);
    if (!secret || merchant_id !== process.env.PAYHERE_MERCHANT_ID || expected !== md5sig) {
      throw new CheckoutError('Invalid signature', 401);
    }
    const order: any = await strapi.documents(ORDER).findFirst({ filters: { orderNumber: order_id } });
    if (!order) throw new CheckoutError('Order not found', 404);
    if (Number(payhere_amount).toFixed(2) !== Number(order.total).toFixed(2)) throw new CheckoutError('Amount mismatch', 400);

    const code = Number(status_code);
    const data: any = { paymentReference: payment_id, paymentPayload: body };
    if (code === 2) { data.paymentStatus = 'paid'; if (order.orderStatus === 'pending') data.orderStatus = 'confirmed'; }
    else if (code === 0) data.paymentStatus = 'pending';
    else {
      data.paymentStatus = 'failed';
      data.orderStatus = 'cancelled';
      if (!order.stockRestored) {
        const full: any = await strapi.documents(ORDER).findOne({ documentId: order.documentId, populate: { items: true } });
        await this.adjustStock(full.items || [], 1);
        data.stockRestored = true;
      }
    }
    await strapi.documents(ORDER).update({ documentId: order.documentId, data });
    return { ok: true };
  },

  publicOrder(o: any) {
    return {
      orderNumber: o.orderNumber, createdAt: o.createdAt, orderStatus: o.orderStatus, paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod, items: (o.items || []).map(({ id, ...i }: any) => i),
      subtotal: o.subtotal, discount: o.discount, shippingFee: o.shippingFee, total: o.total, currency: o.currency,
      courier: o.courier, trackingNumber: o.trackingNumber, firstName: o.firstName,
      shippingAddress: o.shippingAddress ? { city: o.shippingAddress.city, district: o.shippingAddress.district } : null,
    };
  },
});
