import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { CaretRightIcon, PackageIcon } from '@/components/icons';
import { Screen } from '@/components/Screen';
import { Touchable } from '@/components/Touchable';
import { useCategories, useProducts, visibleCategories } from '@/features/catalog/api';
import { storeImage } from '@/data/images';
import { QueryError } from '@/features/catalog/QueryError';
import { TabNav } from '@/features/nav/TabNav';
import { colors, radius, space } from '@/theme/tokens';

export default function CategoriesScreen() {
  const categories = useCategories();
  const products = useProducts();

  return (
    <Screen label="Kategori" footer={<TabNav />} refreshing={categories.isRefetching || products.isRefetching}
      onRefresh={() => { categories.refetch(); products.refetch(); }}>
      <AppText variant="greeting" role="heading" aria-level={1}>Kategori</AppText>

      {categories.isPending ? (
        <View style={styles.list} aria-busy>
          {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.row, styles.skeleton]} />)}
        </View>
      ) : categories.isError && !categories.data ? (
        <QueryError title="Kategori belum termuat" error={categories.error} onRetry={() => categories.refetch()} />
      ) : (
        <View style={styles.list}>
          {visibleCategories(categories.data, products.data).map((c) => {
            const items = (products.data ?? []).filter((p) => p.category === c.slug);
            // Sampul pilihan pemilik; bila kosong, foto produk pertama di kategori ini.
            const cover = storeImage(c.coverPath) ?? items[0]?.cardImage;
            return (
              <Touchable key={c.slug} role="link"
                aria-label={`${c.name}, ${items.length ? `${items.length} produk` : 'belum ada produk'}`}
                onPress={() => router.push({ pathname: '/kategori/[slug]', params: { slug: c.slug } })}
                style={({ hovered }) => [styles.row, hovered && styles.hover]}>
                <View style={styles.cover}>
                  {cover ? (
                    <Image source={cover} style={styles.coverImg} contentFit="cover" accessibilityLabel="" />
                  ) : (
                    <PackageIcon size={24} color={colors.goldDeep} aria-hidden />
                  )}
                </View>
                <View style={styles.text}>
                  <AppText variant="cardName">{c.name}</AppText>
                  <AppText variant="meta" tone="mute" numberOfLines={2}>{c.description}</AppText>
                  <AppText variant="meta" tone={items.length ? 'goldDeep' : 'mute'}>
                    {products.data ? (items.length ? `${items.length} produk` : 'Belum ada produk') : ' '}
                  </AppText>
                </View>
                <CaretRightIcon size={18} color={colors.mute} aria-hidden />
              </Touchable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: colors.paper,
    borderRadius: radius.card, padding: space.md, minHeight: 96,
  },
  skeleton: { backgroundColor: '#F1EADB' },
  hover: { backgroundColor: '#FFFDF8' },
  cover: {
    width: 72, height: 72, borderRadius: radius.photo, backgroundColor: colors.sand, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  coverImg: { width: '100%', height: '100%' },
  text: { flex: 1, gap: 2 },
});
