/** Anonymous storefront events. Only our Next.js server may post (shared secret). */
export default {
  routes: [{ method: 'POST', path: '/analytics/collect', handler: 'analytics.collect', config: { auth: false } }],
};
