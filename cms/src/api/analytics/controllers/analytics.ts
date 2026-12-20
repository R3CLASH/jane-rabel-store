import type { Core } from '@strapi/strapi';
import { cleanEvent, insertEvents } from '../../../analytics/store';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async collect(ctx: any) {
    const secret = process.env.STOREFRONT_SECRET;
    if (secret && ctx.request.headers['x-storefront-secret'] !== secret) return ctx.forbidden('Forbidden');
    const body = ctx.request.body || {};
    const list: any[] = Array.isArray(body.events) ? body.events.slice(0, 25) : [];
    const rows = list.map(cleanEvent).filter(Boolean) as any[];
    try {
      await insertEvents(strapi, rows);
    } catch (e) {
      strapi.log.warn(`[analytics] could not store events: ${(e as Error).message}`);
    }
    ctx.status = 202;
    ctx.body = { stored: rows.length };
  },
});
