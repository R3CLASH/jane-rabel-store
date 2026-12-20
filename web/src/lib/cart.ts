'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { track } from './track';

export type CartItem = {
  key: string; documentId: string; slug: string; name: string; image?: string | null;
  size?: string | null; price: number; compareAtPrice?: number | null; quantity: number; maxQty?: number;
};

type CartState = {
  items: CartItem[]; open: boolean;
  add: (item: Omit<CartItem, 'key' | 'quantity'>, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [], open: false,
      add: (item, qty = 1) => { track('add_to_cart', { productSlug: item.slug, quantity: qty, value: item.price * qty }); set((s) => {
        const key = `${item.documentId}:${item.size ?? ''}`;
        const existing = s.items.find((i) => i.key === key);
        const cap = (n: number) => Math.min(n, item.maxQty ?? 20, 20);
        const items = existing
          ? s.items.map((i) => (i.key === key ? { ...i, ...item, quantity: cap(i.quantity + qty) } : i))
          : [...s.items, { ...item, key, quantity: cap(qty) }];
        return { items, open: true };
      }); },
      setQty: (key, qty) => set((s) => ({
        items: qty <= 0 ? s.items.filter((i) => i.key !== key) : s.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(qty, i.maxQty ?? 20, 20) } : i)),
      })),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ open }),
    }),
    { name: 'jr-cart', partialize: (s) => ({ items: s.items }) },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((n, i) => n + i.price * i.quantity, 0);
