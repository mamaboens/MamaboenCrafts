import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { useCategories, useProducts } from '@/features/catalog/api';
import { ProductGrid, ProductGridSkeleton } from '@/features/catalog/ProductGrid';
import { QueryError } from '@/features/catalog/QueryError';
import { space } from '@/theme/tokens';

export default function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const categories = useCategories();
  const products = useProducts();
  const category = categories.data?.find((c) => c.slug === slug);
  const list = (products.data ?? []).filter((p) => p.category === slug);

  return (
    <Screen label={category?.name ?? 'Kategori'}>
      <PageHeader title={category?.name ?? 'Kategori'} fallback="/kategori" />
      {category?.description ? <AppText variant="body" tone="mute">{category.description}</AppText> : null}

      {products.isPending || categories.isPending ? (
        <ProductGridSkeleton />
      ) : (products.isError && !products.data) ? (
        <QueryError error={products.error} onRetry={() => products.refetch()} />
      ) : !category ? (
        <StateView kind="error" title="Kategori tidak ditemukan"
          message="Tautan ini mungkin sudah lama. Pilih kategori dari daftar."
          actionLabel="Lihat semua kategori" onAction={() => router.replace('/kategori')} />
      ) : list.length === 0 ? (
        <StateView kind="empty" title={`Belum ada ${category.name}`}
          message="Produk untuk kategori ini sedang disiapkan. Lihat kategori lain dulu."
          actionLabel="Lihat semua kategori" onAction={() => router.replace('/kategori')} />
      ) : (
        <View style={{ gap: space.md }}>
          <AppText variant="meta" tone="mute">{list.length} produk</AppText>
          <ProductGrid products={list} />
        </View>
      )}
    </Screen>
  );
}
