import type { Core } from '@strapi/strapi';
import { tidyAdminLayouts } from './admin-layout';
import { bootAnalytics, registerAnalyticsRoutes } from './analytics';
import { seedDemo } from './seed';
import { importClientProducts } from './seed/client-import';

const PUBLIC_READ: Record<string, string[]> = {
  'api::product.product': ['find', 'findOne'],
  'api::category.category': ['find', 'findOne'],
  'api::collection.collection': ['find', 'findOne'],
  'api::page.page': ['find', 'findOne'],
  'api::testimonial.testimonial': ['find', 'findOne'],
  'api::global.global': ['find'],
  'api::homepage.homepage': ['find'],
  'api::navigation.navigation': ['find'],
};

async function grantReadAccess(strapi: Core.Strapi) {
  const roles = await strapi.db.query('plugin::users-permissions.role').findMany({ where: { type: { $in: ['public', 'authenticated'] } } });
  for (const role of roles) {
    for (const [uid, actions] of Object.entries(PUBLIC_READ)) {
      for (const a of actions) {
        const action = `${uid}.${a}`;
        const exists = await strapi.db.query('plugin::users-permissions.permission').findOne({ where: { action, role: role.id } });
        if (!exists) await strapi.db.query('plugin::users-permissions.permission').create({ data: { action, role: role.id } });
      }
    }
  }
}

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    registerAnalyticsRoutes(strapi);
    // When an admin cancels or refunds an order, put the stock back (once).
    strapi.documents.use(async (context, next) => {
      const result: any = await next();
      if (context.uid === 'api::order.order' && context.action === 'update') {
        const data: any = (context.params as any)?.data || {};
        if (['cancelled', 'refunded'].includes(data.orderStatus) && result?.documentId) {
          const order: any = await strapi.documents('api::order.order').findOne({ documentId: result.documentId, populate: { items: true } });
          if (order && !order.stockRestored) {
            await (strapi.service('api::checkout.checkout') as any).adjustStock(order.items || [], 1);
            await strapi.documents('api::order.order').update({ documentId: order.documentId, data: { stockRestored: true } as any });
          }
        }
      }
      return result;
    });
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantReadAccess(strapi);
    try { await bootAnalytics(strapi); } catch (e) { strapi.log.error('[analytics] setup failed', e); }
    try { await tidyAdminLayouts(strapi); } catch (e) { strapi.log.warn(`[admin-layout] skipped: ${(e as Error).message}`); }
    if (process.env.SEED_DEMO !== 'false') {
      try { await seedDemo(strapi); } catch (e) { strapi.log.error('[seed] failed', e); }
    }
    try { await importClientProducts(strapi); } catch (e) { strapi.log.error('[client-import] failed', e); }
  },
};
