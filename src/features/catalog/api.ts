import { useQuery } from '@tanstack/react-query';

import { productImage, productImages } from '@/data/images';
import type { Category, Product, StoreProfile } from '@/data/types';
import { supabase } from '@/lib/supabase';

export class ConfigError extends Error {}

function client() {
  if (!supabase) throw new ConfigError('Alamat server belum diisi di file .env.');
  return supabase;
}

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  material: string;
  description: string;
  is_active: boolean;
  needs_rights_check: boolean;
  created_at: string;
  category: { slug: string; name: string } | null;
  product_images: { path: string; sort_order: number }[];
  product_variants: { id: string; label: string; price: number; stock: number; reserved: number; sort_order: number }[];
};

const PRODUCT_SELECT =
  'id, slug, name, material, description, is_active, needs_rights_check, created_at,' +
  ' category:categories(slug, name),' +
  ' product_images(path, sort_order),' +
  ' product_variants(id, label, price, stock, reserved, sort_order)';

function toProduct(r: ProductRow): Product {
  const paths = [...r.product_images].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.path);
  const imgs = productImages(paths);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.category?.slug ?? '',
    categoryName: r.category?.name,
    material: r.material,
    description: r.description,
    isActive: r.is_active,
    needsRightsCheck: r.needs_rights_check,
    createdAt: r.created_at,
    cardImage: imgs.card,
    detailImage: imgs.detail,
    gallery: paths.map((x) => productImage(x, 'detail')!).filter(Boolean),
    variants: [...r.product_variants]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((v) => ({ id: v.id, label: v.label, price: v.price, stock: Math.max(v.stock - v.reserved, 0) })),
  };
}

/** Semua produk aktif. Katalog kecil, jadi filter dan cari dilakukan di perangkat. */
export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const { data, error } = await client()
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as ProductRow[]).map(toProduct);
    },
  });
}

export function useProduct(slug: string | undefined) {
  const all = useProducts();
  return { ...all, data: all.data?.find((p) => p.slug === slug) };
}

/** Untuk kunci cache yang dipakai ulang oleh mutasi pemilik. */
export const catalogKeys = ['products', 'categories', 'store-profile', 'showcases'] as const;

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await client()
        .from('categories')
        .select('id, slug, name, description, cover_path, sort_order')
        .order('sort_order');
      if (error) throw error;
      return (data as { id: string; slug: string; name: string; description: string | null; cover_path: string | null; sort_order: number }[])
        .map((c): Category => ({ id: c.id, slug: c.slug, name: c.name, description: c.description, coverPath: c.cover_path, sortOrder: c.sort_order }));
    },
  });
}

export function useStoreProfile() {
  return useQuery({
    queryKey: ['store-profile'],
    queryFn: async (): Promise<StoreProfile> => {
      const { data, error } = await client()
        .from('store_profile')
        .select('headline, story, process_steps, whatsapp, instagram, city, bank_name, bank_account_name, bank_account_number')
        .maybeSingle();
      if (error) throw error;
      return {
        headline: data?.headline ?? null,
        story: data?.story ?? null,
        processSteps: (data?.process_steps as StoreProfile['processSteps']) ?? [],
        whatsapp: data?.whatsapp ?? null,
        instagram: data?.instagram ?? null,
        city: data?.city ?? null,
        bankName: data?.bank_name ?? null,
        bankAccountName: data?.bank_account_name ?? null,
        bankAccountNumber: data?.bank_account_number ?? null,
      };
    },
  });
}

/**
 * Kategori yang ditampilkan ke pelanggan: hanya yang punya produk aktif.
 * Kategori yang semua produknya ditarik (misal gantungan kunci karakter) tidak muncul sebagai kategori kosong.
 */
export function visibleCategories(categories: Category[] | undefined, products: Product[] | undefined): Category[] {
  if (!categories) return [];
  if (!products) return categories;
  const used = new Set(products.map((p) => p.category));
  return categories.filter((c) => used.has(c.slug));
}

/** Pesan error yang bisa dibaca pelanggan: penyebab + langkah berikutnya. */
export function describeError(err: unknown): string {
  if (err instanceof ConfigError) return 'Aplikasi belum tersambung ke server toko. Hubungi pemilik toko.';
  const msg = err instanceof Error ? err.message : String(err);
  if (/fetch|network|Failed to fetch|timeout/i.test(msg)) return 'Koneksi terputus. Periksa internet, lalu coba lagi.';
  return 'Server toko sedang bermasalah. Coba lagi beberapa saat lagi.';
}
