import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Core } from '@strapi/strapi';
import { toBlocks } from './blocks';

/**
 * Adds the client's real products from seed/client-products/products.json (+ images/) when the CMS starts.
 *
 * Safe to run on every boot:
 * - a product is created only if no product with the same slug exists yet;
 * - for an existing product, only photos it doesn't have yet are added (matched by file name);
 * - nothing else is ever changed, so edits made in the dashboard are kept.
 */
const DIR = path.join(process.cwd(), 'seed', 'client-products');
const SIZES = ['UK 6 - XS', 'UK 8 - S', 'UK 10 - M', 'UK 12 - L', 'UK 14 - XL', 'UK 16 - XXL'];

type Item = {
  slug: string; name: string; sku: string; price: number; compareAtPrice?: number | null; color?: string; fabric?: string;
  shortDescription?: string; description?: string; categories: string[]; collections: string[]; images: string[];
  sizes?: string[]; sortRank?: number;
};

async function uploadImage(strapi: Core.Strapi, file: string, alt: string) {
  const src = path.join(DIR, 'images', file);
  if (!fs.existsSync(src)) { strapi.log.warn(`[client-import] missing image ${file}`); return null; }
  const tmp = path.join(os.tmpdir(), `jr-import-${Date.now()}-${file}`);
  fs.copyFileSync(src, tmp); // the upload service removes its input file
  const [f] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { alternativeText: alt, name: file } },
    files: { filepath: tmp, originalFilename: file, mimetype: 'image/jpeg', size: fs.statSync(tmp).size },
  });
  return f;
}

export async function importClientProducts(strapi: Core.Strapi) {
  const file = path.join(DIR, 'products.json');
  if (!fs.existsSync(file)) return;
  const items: Item[] = JSON.parse(fs.readFileSync(file, 'utf8'));
  const products = strapi.documents('api::product.product');
  const idsBySlug = async (uid: string, slugs: string[]) => {
    if (!slugs.length) return [];
    const docs: any[] = await strapi.documents(uid as any).findMany({ filters: { slug: { $in: slugs } }, fields: ['documentId'], limit: 100 } as any);
    return docs.map((d) => d.documentId);
  };
  let created = 0, updated = 0;

  for (const [i, it] of items.entries()) {
    try {
      const existing: any = await products.findFirst({ filters: { slug: it.slug }, populate: { images: { fields: ['name'] } } } as any);
      if (!existing) {
        const images: number[] = [];
        for (const img of it.images) { const f = await uploadImage(strapi, img, it.name); if (f) images.push(f.id); }
        await products.create({
          data: {
            name: it.name, slug: it.slug, sku: it.sku, price: it.price, compareAtPrice: it.compareAtPrice ?? null,
            color: it.color ?? null, fabric: it.fabric ?? null, shortDescription: it.shortDescription ?? null,
            description: it.description ? toBlocks(it.description) : null,
            productType: 'apparel',
            // Stock per size wasn't supplied, so every size stays orderable until the team enters real stock
            // and turns "Track stock" on for the product.
            trackInventory: false, stock: 0,
            variants: (it.sizes || SIZES).map((size) => ({ size, stock: 0 })),
            isNewArrival: true, isBestSeller: false, sortRank: it.sortRank ?? 1000 - i,
            images,
            categories: await idsBySlug('api::category.category', it.categories),
            collections: await idsBySlug('api::collection.collection', it.collections),
          } as any,
          status: 'published',
        });
        created++;
        continue;
      }
      // Existing product: only add photos it doesn't have yet.
      const have = new Set((existing.images || []).map((m: any) => m.name));
      const missing = it.images.filter((n) => !have.has(n));
      if (!missing.length) continue;
      const add: number[] = [];
      for (const img of missing) { const f = await uploadImage(strapi, img, it.name); if (f) add.push(f.id); }
      if (!add.length) continue;
      const full: any = await products.findOne({ documentId: existing.documentId, populate: { images: { fields: ['id'] } } } as any);
      await products.update({ documentId: existing.documentId, data: { images: [...(full.images || []).map((m: any) => m.id), ...add] } as any });
      // Re-publish so the live product gets the new photos – unless the team has unpublished it on purpose.
      const live = await products.findOne({ documentId: existing.documentId, status: 'published', fields: ['id'] } as any);
      if (live) await products.publish({ documentId: existing.documentId } as any);
      updated++;
    } catch (e) {
      strapi.log.error(`[client-import] ${it.slug}: ${(e as Error).message}`);
    }
  }
  if (created || updated) strapi.log.info(`[client-import] added ${created} products, added photos to ${updated}`);
}
