import type { Core } from '@strapi/strapi';
import { ensureEventsTable, pruneEvents } from './store';
import { buildSummary } from './summary';

/** Admin-only API used by the Analytics page in the dashboard: GET /jr-analytics/summary?from=YYYY-MM-DD&to=YYYY-MM-DD */
export function registerAnalyticsRoutes(strapi: Core.Strapi) {
  strapi.server.routes({
    type: 'admin',
    prefix: '/jr-analytics',
    routes: [
      {
        method: 'GET',
        path: '/summary',
        handler: async (ctx: any) => {
          ctx.body = { data: await buildSummary(strapi, { from: ctx.query.from, to: ctx.query.to }) };
        },
        config: { policies: ['admin::isAuthenticatedAdmin'] },
        info: { pluginName: 'admin' },
      },
    ],
  } as any);
}

export async function bootAnalytics(strapi: Core.Strapi) {
  await ensureEventsTable(strapi);
  await pruneEvents(strapi).catch(() => {});
  const timer = setInterval(() => pruneEvents(strapi).catch(() => {}), 24 * 3600_000);
  timer.unref?.();
}
