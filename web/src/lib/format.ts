export function formatPrice(value: number | string | null | undefined, label = 'Rs') {
  const n = Number(value ?? 0);
  return `${label} ${n.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

import type { Product } from './types';

export function isOnSale(p: Pick<Product, 'price' | 'compareAtPrice'>) {
  return !!p.compareAtPrice && Number(p.compareAtPrice) > Number(p.price);
}

export function totalStock(p: Product) {
  if (!p.trackInventory) return Infinity;
  if (p.variants?.length) return p.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
  return Number(p.stock || 0);
}

export const isSoldOut = (p: Product) => totalStock(p) <= 0;
export const hasOptions = (p: Product) => (p.variants?.length ?? 0) > 1;

export function plainText(blocks: any, max = 160) {
  if (!Array.isArray(blocks)) return '';
  const text = blocks.flatMap((b: any) => (b.children || []).map((c: any) => c.text || '')).join(' ').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
