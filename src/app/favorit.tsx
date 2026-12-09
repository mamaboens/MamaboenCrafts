import { View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { HeartIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { useCart } from '@/features/cart/store';
import { useProducts } from '@/features/catalog/api';
import { ProductGrid, ProductGridSkeleton } from '@/features/catalog/ProductGrid';
import { QueryError } from '@/features/catalog/QueryError';
import { colors, space } from '@/theme/tokens';

export default function FavoritesScreen() {
  const liked = useCart((s) => s.liked);
  const products = useProducts();

  const items = (products.data ?? []).filter((p) => liked.includes(p.slug));

  return (
    <Screen label="Produk favorit" refreshing={products.isRefetching} onRefresh={() => { products.refetch(); }}>
      <PageHeader title="Favorit" fallback="/akun" />

      {products.isPending && !products.data ? (
        <ProductGridSkeleton />
      ) : products.isError && !products.data ? (
        <QueryError title="Produk favorit belum termuat" error={products.error} onRetry={() => { products.refetch(); }} />
      ) : items.length === 0 ? (
        <StateView
          kind="empty"
          icon={<HeartIcon size={28} color={colors.goldDeep} />}
          title="Belum ada produk favorit"
          message="Ketuk ikon hati di kartu atau halaman produk untuk menyimpannya di sini."
          actionLabel="Lihat katalog"
          onAction={() => router.replace('/kategori')}
        />
      ) : (
        <View style={{ gap: space.md }}>
          <AppText variant="meta" tone="mute">
            {items.length} produk tersimpan di perangkat ini.
          </AppText>
          <ProductGrid products={items} />
        </View>
      )}
    </Screen>
  );
}
