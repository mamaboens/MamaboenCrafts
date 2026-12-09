import { StateView } from '@/components/StateView';
import type { Category, Product } from '@/data/types';
import { ProductGrid } from './ProductGrid';

type Props = { products: Product[]; categories: Category[]; category: string; onReset: () => void; newSlugs?: string[] };

export function FilteredProducts({ products, categories, category, onReset, newSlugs }: Props) {
  const list = category === 'semua' ? products : products.filter((p) => p.category === category);
  if (list.length === 0) {
    const name = categories.find((c) => c.slug === category)?.name ?? 'produk';
    return (
      <StateView
        kind="empty"
        title={`Belum ada ${name}`}
        message="Produk untuk kategori ini sedang disiapkan. Lihat kategori lain dulu."
        actionLabel="Tampilkan semua produk"
        onAction={onReset}
      />
    );
  }
  return <ProductGrid products={list} newSlugs={newSlugs} />;
}
