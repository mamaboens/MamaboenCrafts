import { catalog } from './catalog.generated';
import type { Product } from './types';

/** Produk yang dipajang ke pelanggan. Produk menunggu cek hak cipta tidak ikut. */
export const activeProducts: Product[] = catalog.products.filter((p) => p.isActive);
export const hiddenCount: number = catalog.hiddenCount ?? catalog.products.filter((p) => !p.isActive).length;
export const categories = catalog.categories;

export function productBySlug(slug: string): Product | undefined {
  return activeProducts.find((p) => p.slug === slug);
}

export function categoryName(slug: string): string {
  return categories.find((c) => c.slug === slug)?.name ?? slug;
}

/** Varian pertama yang masih ada stoknya, untuk tambah cepat dari card. */
export function firstAvailable(p: Product) {
  return p.variants.find((v) => v.stock > 0) ?? null;
}
