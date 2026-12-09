import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import type { ProcessStep } from '@/data/types';
import { supabase } from '@/lib/supabase';

function db() {
  if (!supabase) throw new Error('Alamat server belum diisi di file .env.');
  return supabase;
}

export type StockReason = 'produksi' | 'koreksi' | 'rusak';

export type OwnerVariant = { id: string; label: string; price: number; stock: number; reserved: number };

export type OwnerProduct = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryName: string;
  material: string;
  description: string;
  isActive: boolean;
  needsRightsCheck: boolean;
  lowStockThreshold: number;
  images: string[];
  variants: OwnerVariant[];
};

type Row = {
  id: string; slug: string; name: string; material: string; description: string; is_active: boolean;
  needs_rights_check: boolean; low_stock_threshold: number; category_id: string;
  category: { name: string } | null;
  product_images: { path: string; sort_order: number }[];
  product_variants: { id: string; label: string; price: number; stock: number; reserved: number; sort_order: number }[];
};

/** Stok yang masih bisa dijual = stok fisik dikurangi yang dikunci pesanan belum dibayar. */
export const available = (v: OwnerVariant) => Math.max(v.stock - v.reserved, 0);
export const isLowStock = (p: OwnerProduct) => p.isActive && p.variants.some((v) => available(v) <= p.lowStockThreshold);

/** Semua produk termasuk yang nonaktif (RLS: hanya pemilik yang bisa melihat produk nonaktif). */
export function useOwnerProducts() {
  return useQuery({
    queryKey: ['owner-products'],
    queryFn: async () => {
      const { data, error } = await db()
        .from('products')
        .select('id, slug, name, material, description, is_active, needs_rights_check, low_stock_threshold, category_id,' +
          ' category:categories(name), product_images(path, sort_order), product_variants(id, label, price, stock, reserved, sort_order)')
        .order('name');
      if (error) throw error;
      return (data as unknown as Row[]).map((r): OwnerProduct => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        categoryId: r.category_id,
        categoryName: r.category?.name ?? '',
        material: r.material,
        description: r.description,
        isActive: r.is_active,
        needsRightsCheck: r.needs_rights_check,
        lowStockThreshold: r.low_stock_threshold,
        images: [...r.product_images].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.path),
        variants: [...r.product_variants].sort((a, b) => a.sort_order - b.sort_order)
          .map((v) => ({ id: v.id, label: v.label, price: v.price, stock: v.stock, reserved: v.reserved })),
      }));
    },
  });
}

/** Setelah pemilik mengubah sesuatu, katalog pelanggan di perangkat ini juga dimuat ulang. */
function useRefresh() {
  const qc = useQueryClient();
  return (...keys: string[]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export type ProductInput = {
  id?: string;
  name: string;
  category_id: string;
  material: string;
  description: string;
  is_active: boolean;
  low_stock_threshold: number;
  images: string[];
  variants: { id?: string; label: string; price: number; initial_stock?: number }[];
};

export function useSaveProduct() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (p: ProductInput) => {
      const { data, error } = await db().rpc('owner_save_product', { p });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => refresh('owner-products', 'products', 'stock-history'),
  });
}

export function useDeleteProduct() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async ({ id, images }: { id: string; images: string[] }) => {
      const { error } = await db().rpc('owner_delete_product', { p_id: id });
      if (error) throw error;
      await removeUploads('product-images', images);
    },
    onSuccess: () => refresh('owner-products', 'products', 'showcases'),
  });
}

export function useAdjustStock() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (a: { variantId: string; delta: number; reason: StockReason; note?: string }) => {
      const { data, error } = await db().rpc('adjust_stock', {
        p_variant_id: a.variantId, p_delta: a.delta, p_reason: a.reason, p_note: a.note?.trim() || null,
      });
      if (error) throw error;
      return data as number;
    },
    onSuccess: () => refresh('owner-products', 'products', 'stock-history'),
  });
}

export type StockMove = {
  id: number;
  variantLabel: string;
  delta: number;
  reason: 'produksi' | 'koreksi' | 'rusak' | 'pesanan' | 'pembatalan';
  note: string | null;
  actorName: string | null;
  createdAt: string;
};

export function useStockHistory(productId: string | undefined) {
  return useQuery({
    enabled: !!productId,
    queryKey: ['stock-history', productId],
    queryFn: async () => {
      const { data, error } = await db()
        .from('stock_movements')
        .select('id, delta, reason, note, actor, created_at, variant:product_variants!inner(label, product_id)')
        .eq('variant.product_id', productId!)
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      const rows = data as unknown as {
        id: number; delta: number; reason: StockMove['reason']; note: string | null; actor: string | null;
        created_at: string; variant: { label: string };
      }[];
      // Nama pelaku: beberapa akun pemilik bisa mengubah stok (K6).
      const ids = [...new Set(rows.map((r) => r.actor).filter((x): x is string => !!x))];
      const names = new Map<string, string>();
      if (ids.length) {
        const { data: ps } = await db().from('profiles').select('id, full_name').in('id', ids);
        (ps ?? []).forEach((p: { id: string; full_name: string }) => names.set(p.id, p.full_name));
      }
      return rows.map((r): StockMove => ({
        id: r.id, variantLabel: r.variant.label, delta: r.delta, reason: r.reason, note: r.note,
        actorName: r.actor ? names.get(r.actor) || null : null, createdAt: r.created_at,
      }));
    },
  });
}

// ---------- Kategori ----------

export type CategoryInput = { id?: string; slug?: string; name: string; description: string; cover_path: string | null; sort_order: number };

export function useSaveCategory() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (c: CategoryInput) => {
      const { id, ...rest } = c;
      const { error } = id
        ? await db().from('categories').update({ name: rest.name, description: rest.description || null, cover_path: rest.cover_path }).eq('id', id)
        : await db().from('categories').insert({ ...rest, description: rest.description || null });
      if (error) throw error;
    },
    onSuccess: () => refresh('categories', 'owner-products', 'products'),
  });
}

export function useMoveCategory() {
  const refresh = useRefresh();
  return useMutation({
    /** Simpan urutan baru: hanya baris yang nomornya berubah yang dikirim. */
    mutationFn: async (rows: { id: string; sort_order: number }[]) => {
      for (const r of rows) {
        const { error } = await db().from('categories').update({ sort_order: r.sort_order }).eq('id', r.id);
        if (error) throw error;
      }
    },
    onSuccess: () => refresh('categories'),
  });
}

export function useDeleteCategory() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => refresh('categories'),
  });
}

// ---------- Showcase ----------

export type ShowcaseInput = {
  month: string;
  theme: string;
  description: string;
  banner_path: string | null;
  items: { product_id: string; kind: 'featured' | 'new' }[];
};

export function useSaveShowcase() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (p: ShowcaseInput) => {
      const { error } = await db().rpc('owner_save_showcase', { p });
      if (error) throw error;
    },
    onSuccess: () => refresh('showcases'),
  });
}

export function useDeleteShowcase() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().from('showcases').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => refresh('showcases'),
  });
}

// ---------- Profil toko ----------

export type StoreInput = {
  headline: string;
  story: string;
  process_steps: ProcessStep[];
  whatsapp: string;
  instagram: string;
  city: string;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
};

export function useSaveStore() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (s: StoreInput) => {
      const { error } = await db().from('store_profile').upsert({
        id: true,
        headline: s.headline.trim() || null,
        story: s.story.trim() || null,
        process_steps: s.process_steps,
        whatsapp: s.whatsapp.replace(/[\s-]/g, '') || null,
        instagram: s.instagram.trim().replace(/^@/, '') || null,
        city: s.city.trim() || null,
        ...(s.bank_name !== undefined ? { bank_name: s.bank_name.trim() || null } : {}),
        ...(s.bank_account_name !== undefined ? { bank_account_name: s.bank_account_name.trim() || null } : {}),
        ...(s.bank_account_number !== undefined ? { bank_account_number: s.bank_account_number.replace(/\s+/g, '') || null } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => refresh('store-profile'),
  });
}

// ---------- Foto ----------

/**
 * Perkecil foto ke sisi terpanjang 1600 px (JPEG 80%) lalu unggah.
 * Foto ponsel bisa 5 MB lebih; versi kecil cukup tajam untuk layar dan hemat kuota pelanggan.
 */
export async function uploadPhoto(bucket: 'product-images' | 'store-media', folder: string, uri: string, width: number, height: number) {
  const resize = width >= height ? { width: Math.min(width, 1600) } : { height: Math.min(height, 1600) };
  const out = await manipulateAsync(uri, [{ resize }], { compress: 0.8, format: SaveFormat.JPEG });
  const body = await (await fetch(out.uri)).arrayBuffer();
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await db().storage.from(bucket).upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}

/** Hapus file unggahan yang tidak dipakai lagi. Foto bawaan aplikasi (path <slug>/detail.jpg) tidak ada di Storage dan dilewati. */
export async function removeUploads(bucket: 'product-images' | 'store-media', paths: string[]) {
  const mine = paths.filter((p) => /\/\d{13}-/.test(p));
  if (mine.length) await db().storage.from(bucket).remove(mine).catch(() => {});
}

/** Pesan error untuk pemilik: penyebab dari server (sudah berbahasa Indonesia) atau langkah berikutnya. */
export function ownerError(err: unknown, fallback: string): string {
  const e = err as { message?: string; code?: string } | undefined;
  const msg = e?.message ?? '';
  if (e?.code === '23503') return 'Masih dipakai data lain, jadi belum bisa dihapus.';
  if (e?.code === '23505') return 'Nama ini sudah dipakai. Pakai nama lain.';
  if (/fetch|network|timeout/i.test(msg)) return 'Koneksi terputus. Periksa internet, lalu coba lagi.';
  if (/khusus pemilik/.test(msg)) return 'Akun ini bukan akun pemilik toko.';
  if (/product_variants_check|product_variants_stock_check/.test(msg)) return 'Stok tidak boleh kurang dari 0 atau dari jumlah yang sedang dipesan.';
  if (/^[a-z]/.test(msg) && !/violates|relation|column|syntax|function|permission|schema/.test(msg) && msg.length < 120) return msg.charAt(0).toUpperCase() + msg.slice(1) + '.';
  return fallback;
}
