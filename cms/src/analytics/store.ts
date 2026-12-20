import type { Core } from '@strapi/strapi';

/**
 * Anonymous storefront events (page views, add to bag, checkout start, searches).
 * Stored in our own table so Strapi's content tools never touch it. No names, emails or IP addresses are kept –
 * visitors are random ids created in the shopper's browser.
 */
export const EVENTS_TABLE = 'jr_analytics_events';
export const EVENT_TYPES = ['pageview', 'add_to_cart', 'checkout_start', 'search', 'purchase'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export type EventRow = {
  created_at: Date;
  type: EventType;
  visitor_id: string;
  session_id: string;
  path: string | null;
  product_slug: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  device: string | null;
  query: string | null;
  results: number | null;
  quantity: number | null;
  value: number | null;
};

const RETENTION_DAYS = Number(process.env.ANALYTICS_RETENTION_DAYS || 400);

export async function ensureEventsTable(strapi: Core.Strapi) {
  const knex = strapi.db.connection;
  if (!(await knex.schema.hasTable(EVENTS_TABLE))) {
    await knex.schema.createTable(EVENTS_TABLE, (t) => {
      t.bigIncrements('id').primary();
      t.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      t.string('type', 20).notNullable();
      t.string('visitor_id', 40).notNullable();
      t.string('session_id', 40).notNullable();
      t.string('path', 300);
      t.string('product_slug', 160);
      t.string('referrer', 200);
      t.string('utm_source', 100);
      t.string('utm_medium', 100);
      t.string('utm_campaign', 100);
      t.string('device', 10);
      t.string('query', 120);
      t.integer('results');
      t.integer('quantity');
      t.decimal('value', 12, 2);
      t.index(['created_at'], 'jr_ae_created_idx');
      t.index(['type', 'created_at'], 'jr_ae_type_created_idx');
    });
    strapi.log.info(`[analytics] created table ${EVENTS_TABLE}`);
  }
}

/** Remove events older than the retention window (default ~13 months). */
export async function pruneEvents(strapi: Core.Strapi) {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 86400_000);
  const n = await strapi.db.connection(EVENTS_TABLE).where('created_at', '<', cutoff).del();
  if (n) strapi.log.info(`[analytics] removed ${n} events older than ${RETENTION_DAYS} days`);
}

const str = (v: unknown, max: number) => {
  if (typeof v !== 'string') return null;
  const s = v.trim().slice(0, max);
  return s ? s : null;
};
const int = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : null;
};
const ID = /^[a-zA-Z0-9-]{8,40}$/;

/** Validate and clean one event sent by the storefront. Returns null when it should be ignored. */
export function cleanEvent(raw: any): Omit<EventRow, 'created_at'> | null {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type as EventType;
  if (!EVENT_TYPES.includes(type)) return null;
  if (!ID.test(String(raw.visitorId || '')) || !ID.test(String(raw.sessionId || ''))) return null;
  if (type === 'purchase' && !/^JR-\d{6}-\d{4}$/.test(String(raw.orderNumber || ''))) return null;
  let path = str(raw.path, 300);
  if (path && !path.startsWith('/')) path = null;
  if (path) path = path.split('#')[0];
  const slug = str(raw.productSlug, 160);
  const productSlug = slug && /^[a-z0-9-]+$/.test(slug) ? slug : path?.match(/^\/products\/([a-z0-9-]+)/)?.[1] ?? null;
  const device = ['mobile', 'tablet', 'desktop'].includes(raw.device) ? raw.device : null;
  let referrer = str(raw.referrer, 200);
  if (referrer) referrer = referrer.toLowerCase().replace(/^www\./, '');
  return {
    type,
    visitor_id: raw.visitorId,
    session_id: raw.sessionId,
    path,
    product_slug: productSlug,
    referrer,
    utm_source: str(raw.utmSource, 100)?.toLowerCase() ?? null,
    utm_medium: str(raw.utmMedium, 100)?.toLowerCase() ?? null,
    utm_campaign: str(raw.utmCampaign, 100) ?? null,
    device,
    query: type === 'search' ? str(raw.query, 120)?.toLowerCase() ?? null
      : type === 'purchase' ? (/^JR-\d{6}-\d{4}$/.test(String(raw.orderNumber || '')) ? String(raw.orderNumber) : null) : null,
    results: type === 'search' ? int(raw.results, 0, 100000) : null,
    quantity: type === 'add_to_cart' ? int(raw.quantity, 1, 99) : null,
    value: type === 'add_to_cart' || type === 'checkout_start' ? (Number.isFinite(Number(raw.value)) ? Math.max(0, Math.min(10_000_000, Number(raw.value))) : null) : null,
  };
}

export async function insertEvents(strapi: Core.Strapi, rows: Omit<EventRow, 'created_at'>[]) {
  if (!rows.length) return;
  await strapi.db.connection(EVENTS_TABLE).insert(rows);
}
