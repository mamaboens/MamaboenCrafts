import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Satu baris keranjang. Nama, warna, dan harga disalin agar keranjang tampil walau offline. */
export type CartLine = {
  key: string; // variantId, atau slug:label untuk data lokal
  slug: string;
  name: string;
  variant: string;
  price: number;
  quantity: number;
};

type AddInput = Omit<CartLine, 'quantity'> & { max: number };

type CartState = {
  lines: CartLine[];
  liked: string[];
  add: (item: AddInput) => boolean;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  toggleLike: (slug: string) => void;
};

/**
 * Keranjang di perangkat (tamu maupun login). Tersimpan di AsyncStorage.
 * Fase 3: digabung ke tabel cart_items saat checkout.
 */
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      liked: [],
      add: ({ max, ...item }) => {
        const lines = get().lines;
        const found = lines.find((l) => l.key === item.key);
        const next = (found?.quantity ?? 0) + 1;
        if (next > max) return false;
        set({
          lines: found
            ? lines.map((l) => (l.key === item.key ? { ...l, ...item, quantity: next } : l))
            : [...lines, { ...item, quantity: 1 }],
        });
        return true;
      },
      setQuantity: (key, quantity) =>
        set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, quantity } : l)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
      toggleLike: (slug) =>
        set((s) => ({ liked: s.liked.includes(slug) ? s.liked.filter((x) => x !== slug) : [...s.liked, slug] })),
    }),
    { name: 'mamaboen-cart', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.price * l.quantity, 0);

/** Helper: kunci baris dari varian produk. */
export function lineFor(p: { slug: string; name: string }, v: { id?: string; label: string; price: number; stock: number }): AddInput {
  return { key: v.id ?? `${p.slug}:${v.label}`, slug: p.slug, name: p.name, variant: v.label, price: v.price, max: v.stock };
}
