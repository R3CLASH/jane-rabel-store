import type { Core } from '@strapi/strapi';

/**
 * Makes the Strapi dashboard friendlier for the store team:
 * plain-English field labels and help text, product names on order lines,
 * and useful list columns (orders, products, coupons…).
 *
 * Safe to run on every boot: a label is only replaced while it is still the raw field name,
 * and list columns / sort order are only set once, so anything the team changes in
 * "Configure the view" is kept.
 */

const LABELS: Record<string, string> = {
  // shared
  name: 'Name', slug: 'URL slug', title: 'Title', description: 'Description', image: 'Image', banner: 'Banner image',
  seo: 'SEO', sortOrder: 'Sort order', url: 'Link', label: 'Label', text: 'Text', eyebrow: 'Small heading above',
  subtitle: 'Subtitle', ctaLabel: 'Button text', ctaUrl: 'Button link', heading: 'Heading', video: 'Video',
  // product
  shortDescription: 'Short description', price: 'Price (Rs)', compareAtPrice: 'Was price (Rs) – shows a sale badge',
  images: 'Images (first = main, second = hover)', productType: 'Product type', sku: 'SKU', trackInventory: 'Track stock',
  stock: 'Stock (products without sizes)', variants: 'Sizes & stock', modelNote: 'Model note', color: 'Colour',
  fabric: 'Fabric', care: 'Care instructions', isNewArrival: 'Show in New Arrivals', isBestSeller: 'Show in Best Sellers',
  isFeatured: 'Featured', sortRank: 'Sort rank (higher shows first)', categories: 'Categories', collections: 'Collections',
  relatedProducts: 'Related products', priceOverride: 'Price for this size (optional)', size: 'Size',
  // category / collection
  parent: 'Parent category', children: 'Sub-categories', products: 'Products',
  // order
  orderNumber: 'Order number', orderStatus: 'Order status', paymentStatus: 'Payment status', paymentMethod: 'Payment method',
  firstName: 'First name', lastName: 'Last name', email: 'Email', phone: 'Phone', shippingAddress: 'Delivery address',
  items: 'Items ordered', subtotal: 'Subtotal (Rs)', discount: 'Discount (Rs)', shippingFee: 'Delivery fee (Rs)',
  total: 'Total (Rs)', currency: 'Currency', couponCode: 'Discount code used', customerNote: 'Note from customer',
  internalNote: 'Internal note (staff only)', courier: 'Courier', trackingNumber: 'Tracking number',
  paymentReference: 'Payment reference', paymentPayload: 'Payment gateway data', stockRestored: 'Stock returned',
  user: 'Customer account', productDocumentId: 'Product ID', unitPrice: 'Unit price (Rs)', quantity: 'Quantity',
  lineTotal: 'Line total (Rs)',
  // address
  line1: 'Address line 1', line2: 'Address line 2', city: 'City', district: 'District', postalCode: 'Postal code', country: 'Country',
  // coupon
  code: 'Code', discountType: 'Discount type', value: 'Value (% or Rs)', minSubtotal: 'Minimum spend (Rs)',
  maxUses: 'Maximum uses', usedCount: 'Times used', startsAt: 'Starts', expiresAt: 'Expires', active: 'Active',
  // global
  siteName: 'Store name', tagline: 'Tagline', logo: 'Logo', favicon: 'Browser tab icon', announcements: 'Announcement bar messages',
  currencyCode: 'Currency code', currencyLabel: 'Currency label', freeShippingThreshold: 'Free delivery from (Rs)',
  installmentsCount: 'Instalments shown', enableCod: 'Cash on delivery', enableBankTransfer: 'Bank transfer',
  enablePayhere: 'Card payments (PayHere)', enableMintpay: 'Mintpay', enableKoko: 'Koko',
  bankTransferDetails: 'Bank transfer details', whatsappNumber: 'WhatsApp number', storeAddress: 'Store address',
  storeHours: 'Store hours', storeDirectionUrl: 'Google Maps link', storeVisitTitle: 'Store section heading',
  storeVisitText: 'Store section text', storeVisitImage: 'Store photo', socialLinks: 'Social media links',
  serviceFeatures: 'Service highlights', footerAbout: 'Footer about text', newsletterTitle: 'Newsletter heading',
  newsletterText: 'Newsletter text', sizeGuide: 'Size guide', defaultSeo: 'Default SEO',
  // homepage
  heroSlides: 'Hero slides', mobileImage: 'Mobile image (optional)', theme: 'Text colour', tilesEyebrow: 'Collection tiles intro',
  tilesHeading: 'Collection tiles heading', collectionTiles: 'Collection tiles', newArrivals: 'New Arrivals section',
  bestSellers: 'Best Sellers section', promoBanner: 'Promo banner', featuredEdit: 'Featured edit section',
  videoBlock: 'Video block', poster: 'Video cover image', ugcHeading: 'Customer photos heading', ugcText: 'Customer photos text',
  ugcImages: 'Customer photos', instagramHandle: 'Instagram handle', instagramUrl: 'Instagram link',
  aboutHeading: 'About heading', aboutPillars: 'About points', testimonialsEyebrow: 'Reviews intro',
  testimonialsHeading: 'Reviews heading', source: 'Show products from', limit: 'How many products', layout: 'Layout',
  // navigation
  mainMenu: 'Main menu', footerLinks: 'Footer links', highlight: 'Highlight in gold', links: 'Drop-down links', features: 'Drop-down pictures',
  // misc
  createdAt: 'Date', updatedAt: 'Last updated', publishedAt: 'Published',
  platform: 'Platform', icon: 'Icon', quote: 'Review', rating: 'Stars (1–5)', content: 'Page content',
  metaTitle: 'SEO title', metaDescription: 'SEO description', shareImage: 'Share image', noIndex: 'Hide from Google',
};

const HELP: Record<string, string> = {
  orderStatus: 'Cancelled or refunded puts the items back in stock automatically.',
  trackingNumber: 'Shown to the customer on the Track Your Order page.',
  courier: 'Shown to the customer on the Track Your Order page.',
  compareAtPrice: 'Leave empty when the item is not on sale.',
  variants: 'Add one row per size. Stock 0 shows the size as sold out.',
  sortRank: 'Higher numbers appear first in "Featured" order.',
  slug: 'Used in the page address, e.g. /products/satin-slip-midi-dress. Lower case, no spaces.',
  whatsappNumber: 'Include the country code, e.g. +94 77 123 4567. Leave empty to hide the WhatsApp button.',
  freeShippingThreshold: 'Orders at or above this amount (after discounts) get free delivery.',
  value: 'For "percentage" enter 10 for 10% off. For "fixed" enter the rupee amount.',
};

const MAIN_FIELD_PREFERENCE = ['name', 'title', 'label', 'orderNumber', 'code', 'size', 'text', 'platform', 'metaTitle', 'email', 'line1'];

const LIST: Record<string, { columns: string[]; sortBy?: string; sortOrder?: 'ASC' | 'DESC' }> = {
  'api::order.order': { columns: ['orderNumber', 'createdAt', 'firstName', 'total', 'orderStatus', 'paymentStatus', 'paymentMethod'], sortBy: 'createdAt', sortOrder: 'DESC' },
  'api::product.product': { columns: ['images', 'name', 'price', 'compareAtPrice', 'isNewArrival', 'isBestSeller', 'sortRank'], sortBy: 'sortRank', sortOrder: 'DESC' },
  'api::coupon.coupon': { columns: ['code', 'discountType', 'value', 'minSubtotal', 'usedCount', 'active', 'expiresAt'] },
  'api::newsletter-subscriber.newsletter-subscriber': { columns: ['email', 'source', 'createdAt'], sortBy: 'createdAt', sortOrder: 'DESC' },
  'api::category.category': { columns: ['image', 'name', 'slug', 'parent', 'sortOrder'], sortBy: 'sortOrder', sortOrder: 'ASC' },
  'api::collection.collection': { columns: ['image', 'name', 'slug'] },
  'api::testimonial.testimonial': { columns: ['name', 'rating', 'sortOrder'] },
  'api::page.page': { columns: ['title', 'slug', 'updatedAt'] },
};

const LAYOUT_VERSION = 1;

export async function tidyAdminLayouts(strapi: Core.Strapi) {
  const store = strapi.db.query('strapi::core-store');
  const flags = strapi.store({ type: 'plugin', name: 'jane-rabel', key: 'admin-layout-versions' });
  const done: Record<string, number> = ((await flags.get({})) as any) || {};
  let flagsChanged = false;
  const prefix = 'plugin_content_manager_configuration_';
  const rows: any[] = await store.findMany({ where: { key: { $startsWith: prefix } } });
  const targets = rows.filter((r) => r.key.includes('content_types::api::') || r.key.includes('components::'));

  for (const row of targets) {
    let cfg: any;
    try { cfg = JSON.parse(row.value); } catch { continue; }
    if (!cfg?.metadatas) continue;
    const uid = row.key.replace(`${prefix}content_types::`, '').replace(`${prefix}components::`, '');
    const attrs = Object.keys(cfg.metadatas).filter((k) => k !== 'id');
    let changed = false;

    for (const field of attrs) {
      const meta = cfg.metadatas[field];
      const nice = LABELS[field];
      if (nice) {
        if (meta.edit && (!meta.edit.label || meta.edit.label === field)) { meta.edit.label = nice; changed = true; }
        if (meta.list && (!meta.list.label || meta.list.label === field)) { meta.list.label = nice.replace(/ \(.*\)$/, '').replace(/ –.*$/, ''); changed = true; }
      }
      if (HELP[field] && meta.edit && !meta.edit.description) { meta.edit.description = HELP[field]; changed = true; }
    }

    const preferred = MAIN_FIELD_PREFERENCE.find((f) => attrs.includes(f));
    const raw = cfg.settings?.mainField;
    if (preferred && cfg.settings && (raw === 'id' || raw === 'productDocumentId' || raw === 'documentId' || !raw)) {
      cfg.settings.mainField = preferred; changed = true;
    }

    const list = LIST[uid];
    if (list && (done[uid] ?? 0) < LAYOUT_VERSION) {
      const cols = list.columns.filter((c) => c === 'createdAt' || c === 'updatedAt' || attrs.includes(c) || cfg.metadatas[c]);
      if (cols.length) cfg.layouts.list = cols;
      if (list.sortBy) { cfg.settings.defaultSortBy = list.sortBy; cfg.settings.defaultSortOrder = list.sortOrder ?? 'ASC'; }
      cfg.settings.pageSize = 20;
      done[uid] = LAYOUT_VERSION; flagsChanged = true;
      changed = true;
    }

    if (changed) await store.update({ where: { id: row.id }, data: { value: JSON.stringify(cfg) } });
  }
  if (flagsChanged) await flags.set({ value: done });
}
