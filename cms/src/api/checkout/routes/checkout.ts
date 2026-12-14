/**
 * Storefront commerce endpoints.
 * Prices, stock and totals are always recalculated here on the server –
 * the storefront only sends product ids, sizes and quantities.
 */
export default {
  routes: [
    { method: 'POST', path: '/checkout/quote', handler: 'checkout.quote', config: { auth: false } },
    { method: 'POST', path: '/checkout', handler: 'checkout.create', config: { auth: false } },
    { method: 'POST', path: '/payments/payhere/notify', handler: 'checkout.payhereNotify', config: { auth: false } },
    { method: 'POST', path: '/orders/track', handler: 'checkout.track', config: { auth: false } },
    { method: 'GET', path: '/account/orders', handler: 'checkout.myOrders', config: { auth: false } },
    { method: 'POST', path: '/newsletter/subscribe', handler: 'checkout.subscribe', config: { auth: false } },
  ],
};
