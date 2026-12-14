import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Core } from '@strapi/strapi';
import { toBlocks } from './blocks';
import { categories, collections, pages } from './content';

const SEED_DIR = path.join(process.cwd(), 'seed');

async function upload(strapi: Core.Strapi, filename: string, alt: string) {
  const src = path.join(SEED_DIR, 'images', filename);
  if (!fs.existsSync(src)) return null;
  // upload() may clean up its input, so hand it a temp copy.
  const tmp = path.join(os.tmpdir(), `jr-seed-${Date.now()}-${filename}`);
  fs.copyFileSync(src, tmp);
  const [file] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { alternativeText: alt, name: filename } },
    files: { filepath: tmp, originalFilename: filename, mimetype: 'image/jpeg', size: fs.statSync(tmp).size },
  });
  return file;
}

export async function seedDemo(strapi: Core.Strapi) {
  const count = await strapi.documents('api::product.product').count({});
  if (count > 0) return;
  strapi.log.info('[seed] Empty catalogue – adding Jane Rabel demo content…');
  const docs = (uid: string) => strapi.documents(uid as any);

  // Categories (parents first)
  const catIds: Record<string, string> = {};
  for (const c of categories) {
    const doc: any = await docs('api::category.category').create({
      data: { name: c.name, slug: c.slug, sortOrder: c.sortOrder, ...(c.parent ? { parent: catIds[c.parent] } : {}) } as any,
      status: 'published',
    });
    catIds[c.slug] = doc.documentId;
  }

  // Collections
  const colIds: Record<string, string> = {};
  for (const c of collections) {
    const img = await upload(strapi, c.image, c.name);
    const doc: any = await docs('api::collection.collection').create({
      data: { name: c.name, slug: c.slug, description: c.description, image: img?.id, banner: img?.id } as any,
      status: 'published',
    });
    colIds[c.slug] = doc.documentId;
  }

  // Products
  const products = JSON.parse(fs.readFileSync(path.join(SEED_DIR, 'products.json'), 'utf8'));
  for (const p of products) {
    const imgs = [];
    for (const n of [1, 2]) {
      const f = await upload(strapi, `${p.slug}-${n}.jpg`, p.name);
      if (f) imgs.push(f.id);
    }
    const description = p.productType === 'gift_voucher'
      ? toBlocks('A Jane Rabel gift voucher – the easy way to give something they will love.\n\nVouchers are sent by email after payment and can be used online or in store within 12 months.')
      : toBlocks(`A Jane Rabel signature piece in ${p.color?.toLowerCase()} ${p.fabric?.toLowerCase()}, cut for an easy, flattering fit.\n\nDesigned to take you from day to evening with the right accessories.`);
    await docs('api::product.product').create({
      data: {
        name: p.name, slug: p.slug, price: p.price, compareAtPrice: p.compareAtPrice ?? null,
        shortDescription: p.productType === 'gift_voucher' ? 'Digital gift voucher' : `${p.color} · ${p.fabric}`,
        description, images: imgs, sku: p.sku, color: p.color, fabric: p.fabric,
        care: p.productType === 'gift_voucher' ? null : 'Gentle hand wash cold. Do not bleach. Cool iron on reverse.',
        modelNote: p.productType === 'gift_voucher' ? null : 'Model is wearing UK 8',
        productType: p.productType || 'apparel', trackInventory: p.trackInventory ?? true, stock: 0,
        variants: p.variants, isNewArrival: p.isNewArrival, isBestSeller: p.isBestSeller, sortRank: p.sortRank,
        categories: p.categories.map((s: string) => catIds[s]).filter(Boolean),
        collections: p.collections.map((s: string) => colIds[s]).filter(Boolean),
      } as any,
      status: 'published',
    });
  }

  // Pages
  for (const pg of pages) {
    await docs('api::page.page').create({ data: { title: pg.title, slug: pg.slug, content: toBlocks(pg.body) } as any, status: 'published' });
  }

  // Testimonials – placeholders only. Replace with real, permission-cleared customer reviews.
  for (let i = 1; i <= 3; i++) {
    await docs('api::testimonial.testimonial').create({
      data: { name: `Customer name ${i}`, quote: 'Replace this with a real customer review collected with their permission.', rating: 5, sortOrder: i } as any,
      status: 'published',
    });
  }

  await docs('api::coupon.coupon').create({
    data: { code: 'WELCOME10', description: '10% off first orders over Rs 5,000 (demo)', discountType: 'percentage', value: 10, minSubtotal: 5000, active: true } as any,
  });

  // Global settings
  const storeImg = await upload(strapi, 'store.jpg', 'Jane Rabel store');
  await docs('api::global.global').create({
    data: {
      siteName: 'Jane Rabel', tagline: "Women's clothing in Sri Lanka",
      announcements: [
        { text: 'Cash on delivery available islandwide', url: '/pages/faq' },
        { text: 'Free islandwide delivery on orders over Rs 12,000', url: '/collections/new-arrivals' },
      ],
      currencyCode: 'LKR', currencyLabel: 'Rs', shippingFee: 450, freeShippingThreshold: 12000, installmentsCount: 3,
      enableCod: true, enableBankTransfer: true, enablePayhere: true, enableMintpay: false, enableKoko: false,
      bankTransferDetails: 'Bank: [Bank name]\nAccount name: Jane Rabel\nAccount no: [Account number]\nBranch: [Branch]\nPlease use your order number as the payment reference and WhatsApp us the slip.',
      email: 'hello@janerabel.lk', phone: '+94 XX XXX XXXX', whatsappNumber: '94XXXXXXXXX',
      storeAddress: '[Store address], Colombo, Sri Lanka', storeHours: 'Mon – Sat, 10.00 am – 7.00 pm', storeDirectionUrl: 'https://maps.google.com',
      storeVisitTitle: 'Come say hello',
      storeVisitText: 'Discover Jane Rabel beyond the screen. Visit our store to see the latest arrivals, try on your favourites and find your perfect fit.',
      storeVisitImage: storeImg?.id,
      socialLinks: [
        { platform: 'instagram', url: 'https://instagram.com/' },
        { platform: 'facebook', url: 'https://facebook.com/' },
        { platform: 'tiktok', url: 'https://tiktok.com/' },
        { platform: 'youtube', url: 'https://youtube.com/' },
      ],
      serviceFeatures: [
        { icon: 'truck', title: 'Islandwide delivery', text: 'Fast, reliable delivery across Sri Lanka. Free on orders over Rs 12,000.' },
        { icon: 'sparkle', title: 'Quality first', text: 'Timeless pieces made with quality fabrics and careful finishing.' },
        { icon: 'chat', title: 'Personal support', text: 'Friendly help before and after you order, right on WhatsApp.' },
        { icon: 'lock', title: 'Safe checkout', text: 'Trusted payment options and encrypted transactions.' },
      ],
      footerAbout: 'Jane Rabel creates timeless pieces for modern women – quality fabrics, effortless silhouettes and confidence in every piece.',
      newsletterTitle: 'Newsletter', newsletterText: 'Sign up for early access to new drops and exclusive offers.',
      sizeGuide: toBlocks(pages.find((p) => p.slug === 'size-guide')!.body),
      defaultSeo: { metaTitle: "Jane Rabel | Women's Clothing Online in Sri Lanka", metaDescription: 'Shop dresses, tops, skirts and sets from Jane Rabel. Islandwide delivery across Sri Lanka, free on orders over Rs 12,000.' },
    } as any,
  });

  // Homepage
  const up = (n: string, alt: string) => upload(strapi, n, alt).then((f) => f?.id);
  const tiles = [
    ['Noir Edit', '/collections/noir-edit', 'tile-noir.jpg'], ['Golden Hour', '/collections/golden-hour', 'tile-golden.jpg'],
    ['New Arrivals', '/collections/new-arrivals', 'tile-new.jpg'], ['Party Wear', '/collections/party-wear', 'tile-party.jpg'],
    ['Office Wear', '/collections/office-wear', 'tile-office.jpg'], ['Sets', '/collections/sets', 'tile-sets.jpg'],
    ['Tops', '/collections/tops', 'tile-tops.jpg'], ['Sale', '/collections/sale', 'tile-sale.jpg'],
  ];
  const tileData = [];
  for (const [label, url, img] of tiles) tileData.push({ label, url, image: await up(img, label) });
  const ugc = [];
  for (let i = 1; i <= 6; i++) ugc.push(await up(`ugc-${i}.jpg`, 'Styled by our customers'));

  await docs('api::homepage.homepage').create({
    data: {
      heroSlides: [
        { eyebrow: 'New season', title: 'The Ruffle Edit', subtitle: 'Soft shapes, statement details.', image: await up('hero-1.jpg', 'The Ruffle Edit'), ctaLabel: 'Shop now', ctaUrl: '/collections/new-arrivals' },
        { eyebrow: 'Evening', title: 'Golden Hour', subtitle: 'Pieces that catch the light.', image: await up('hero-2.jpg', 'Golden Hour'), ctaLabel: 'Shop the edit', ctaUrl: '/collections/golden-hour' },
        { eyebrow: 'Just landed', title: 'Sets & Separates', subtitle: 'Matching made effortless.', image: await up('hero-3.jpg', 'Sets'), ctaLabel: 'Shop sets', ctaUrl: '/collections/sets' },
      ],
      tilesEyebrow: 'Discover signature styles, seasonal favourites and occasion-ready pieces.',
      tilesHeading: 'Shop the collections',
      collectionTiles: tileData,
      newArrivals: { eyebrow: 'New arrivals', heading: 'Fresh styles for every moment', source: 'new_arrivals', limit: 12, layout: 'grid', ctaLabel: 'View all', ctaUrl: '/collections/new-arrivals' },
      bestSellers: { eyebrow: 'Loved by you', heading: 'Best sellers', source: 'best_sellers', limit: 12, layout: 'carousel', ctaLabel: 'View all', ctaUrl: '/collections/best-sellers' },
      promoBanner: { eyebrow: 'Party wear', title: 'Own the night', subtitle: 'Statement dresses made for the evening.', image: await up('banner-night.jpg', 'Own the night'), ctaLabel: 'Explore the collection', ctaUrl: '/collections/party-wear' },
      featuredEdit: { eyebrow: 'Elevated evenings', heading: 'Introducing Golden Hour', source: 'collection', collection: colIds['golden-hour'], limit: 8, layout: 'grid', ctaLabel: 'Shop Golden Hour', ctaUrl: '/collections/golden-hour' },
      videoBlock: { eyebrow: 'Introducing', title: 'Noir Edit', subtitle: 'Pick your shade of confidence.', poster: await up('video-poster.jpg', 'Noir Edit'), ctaLabel: 'Shop Noir Edit', ctaUrl: '/collections/noir-edit' },
      ugcHeading: 'Styled & loved', ugcText: 'Tag @janerabel on Instagram for a chance to be featured.', ugcImages: ugc,
      instagramHandle: '@janerabel', instagramUrl: 'https://instagram.com/',
      aboutHeading: 'About us',
      aboutPillars: [
        { icon: 'sparkle', title: 'Design with purpose', text: 'Every piece is designed to earn its place in your wardrobe – versatile, wearable and made to last.' },
        { icon: 'heart', title: 'Quality you can feel', text: 'We choose fabrics for comfort and drape, and finish every seam with care.' },
        { icon: 'star', title: 'Made for confident women', text: 'Silhouettes that flatter, move with you and take you from day to night.' },
      ],
      testimonialsEyebrow: 'Timeless designs, exceptional quality and confidence in every piece.',
      testimonialsHeading: 'Loved by our customers',
    } as any,
  });

  // Navigation (mirrors the reference site structure)
  const navImg = async (n: string, l: string) => up(n, l);
  await docs('api::navigation.navigation').create({
    data: {
      mainMenu: [
        { label: 'New Arrivals', url: '/collections/new-arrivals' },
        { label: 'Sale', url: '/collections/sale', highlight: true },
        { label: 'Dresses', url: '/collections/dresses',
          links: [{ label: 'All Dresses', url: '/collections/dresses' }, { label: 'Maxi Dresses', url: '/collections/maxi-dresses' }, { label: 'Party Dresses', url: '/collections/party-dresses' }],
          features: [{ label: 'The Party Edit', url: '/collections/party-wear', image: await navImg('tile-party.jpg', 'The Party Edit') }, { label: 'Everyday Elegance', url: '/collections/office-wear', image: await navImg('tile-office.jpg', 'Everyday Elegance') }] },
        { label: 'Tops', url: '/collections/tops',
          links: [{ label: 'All Tops', url: '/collections/tops' }, { label: 'Oversized Tees', url: '/collections/oversized-tees' }],
          features: [{ label: 'Oversized Tees', url: '/collections/oversized-tees', image: await navImg('ugc-2.jpg', 'Oversized Tees') }, { label: 'Tops', url: '/collections/tops', image: await navImg('tile-tops.jpg', 'Tops') }] },
        { label: 'Skirts', url: '/collections/skirts' },
        { label: 'Sets', url: '/collections/sets' },
        { label: 'Gift Vouchers', url: '/collections/gift-vouchers' },
      ],
      footerLinks: [
        { label: 'About Us', url: '/pages/about-us' }, { label: 'Contact Us', url: '/pages/contact' },
        { label: 'Size Guide', url: '/pages/size-guide' }, { label: 'FAQ', url: '/pages/faq' },
        { label: 'Track Your Order', url: '/track-order' }, { label: 'Exchange Policy', url: '/pages/exchange-policy' },
        { label: 'Shipping & Delivery', url: '/pages/shipping' }, { label: 'Terms & Conditions', url: '/pages/terms-conditions' },
        { label: 'Privacy Policy', url: '/pages/privacy-policy' },
      ],
    } as any,
  });
  strapi.log.info('[seed] Demo content ready.');
}
