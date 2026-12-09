import { useQuery } from '@tanstack/react-query';

import type { Product, Showcase } from '@/data/types';
import { useProducts } from '@/features/catalog/api';
import { supabase } from '@/lib/supabase';
import { currentMonth } from '@/lib/month';

type Row = {
  id: string;
  month: string;
  theme: string;
  description: string | null;
  banner_path: string | null;
  showcase_items: { product_id: string; kind: 'featured' | 'new'; sort_order: number }[];
};

function toShowcase(r: Row): Showcase {
  const items = [...r.showcase_items].sort((a, b) => a.sort_order - b.sort_order);
  return {
    id: r.id,
    month: r.month,
    theme: r.theme,
    description: r.description,
    bannerPath: r.banner_path,
    featured: items.filter((i) => i.kind === 'featured').map((i) => i.product_id),
    fresh: items.filter((i) => i.kind === 'new').map((i) => i.product_id),
  };
}

/** Semua showcase, terbaru dulu. Pemilik juga memakai ini untuk menyiapkan bulan depan. */
export function useShowcases() {
  return useQuery({
    queryKey: ['showcases'],
    queryFn: async () => {
      if (!supabase) throw new Error('Alamat server belum diisi di file .env.');
      const { data, error } = await supabase
        .from('showcases')
        .select('id, month, theme, description, banner_path, showcase_items(product_id, kind, sort_order)')
        .order('month', { ascending: false });
      if (error) throw error;
      return (data as Row[]).map(toShowcase);
    },
  });
}

/**
 * Showcase yang boleh dilihat pelanggan: bulan berjalan dan arsip.
 * Showcase bulan depan yang sedang disiapkan pemilik tidak ikut tampil.
 */
export function usePublicShowcases() {
  const q = useShowcases();
  const now = currentMonth();
  const list = q.data?.filter((s) => s.month <= now);
  return { ...q, data: list, current: list?.find((s) => s.month === now) ?? null };
}

/** Produk aktif sesuai urutan id; produk nonaktif atau yang sudah dihapus dilewati. */
export function pickProducts(ids: string[], products: Product[] | undefined): Product[] {
  if (!products) return [];
  const byId = new Map(products.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is Product => !!p);
}

/** Slug produk di deret Produk Baru bulan ini: satu-satunya sumber pita "Baru". */
export function useNewSlugs(): string[] {
  const { current } = usePublicShowcases();
  const products = useProducts();
  return current ? pickProducts(current.fresh, products.data).map((p) => p.slug) : [];
}
