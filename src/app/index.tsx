import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { CollectionBanner } from '@/components/CollectionBanner';
import { CaretRightIcon, MagnifyingGlassIcon, StorefrontIcon } from '@/components/icons';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Touchable } from '@/components/Touchable';
import { brandLogoMark, storeImages } from '@/data/images';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories, useProducts, useStoreProfile, visibleCategories } from '@/features/catalog/api';
import { CategoryFilter } from '@/features/catalog/CategoryFilter';
import { FilteredProducts } from '@/features/catalog/FilteredProducts';
import { ProductGrid, ProductGridSkeleton } from '@/features/catalog/ProductGrid';
import { QueryError } from '@/features/catalog/QueryError';
import { TabNav } from '@/features/nav/TabNav';
import { pickProducts, usePublicShowcases } from '@/features/showcase/api';
import { ShowcaseBanner } from '@/features/showcase/ShowcaseBanner';
import { colors, radius, space } from '@/theme/tokens';

/** Beranda memuat empat produk per deret showcase; sisanya di halaman showcase. */
const ROW = 4;

export default function HomeScreen() {
  const { profile, role } = useAuth();
  const products = useProducts();
  const categories = useCategories();
  const store = useStoreProfile();
  const showcases = usePublicShowcases();
  const [category, setCategory] = useState('semua');

  const firstName = profile?.fullName.split(' ')[0];
  const sc = showcases.current;
  const featured = sc ? pickProducts(sc.featured, products.data) : [];
  const fresh = sc ? pickProducts(sc.fresh, products.data) : [];
  const hasShowcase = !!sc && featured.length + fresh.length > 0;
  const openShowcase = () => sc && router.push({ pathname: '/showcase/[month]', params: { month: sc.month } });

  const refreshing = products.isRefetching || categories.isRefetching || showcases.isRefetching;
  const refresh = () => { products.refetch(); categories.refetch(); store.refetch(); showcases.refetch(); };

  return (
    <Screen label="Beranda Mamaboen Crafts" footer={<TabNav />} refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.brandRow}>
        <Image source={brandLogoMark} style={styles.brandMark} contentFit="contain" accessibilityLabel="" aria-hidden />
        <View style={{ flex: 1, gap: 2 }}>
          {firstName ? <AppText variant="meta" tone="mute">Halo, {firstName}</AppText> : null}
          <AppText variant="greeting" role="heading" aria-level={1}>Mamaboen Crafts</AppText>
        </View>
      </View>

      {role === 'owner' ? (
        <View style={styles.ownerNote}>
          <AppText variant="meta" tone="mute" style={{ flex: 1 }}>Kamu melihat toko seperti pelanggan melihatnya.</AppText>
          <Touchable role="link" aria-label="Buka Dashboard pemilik" onPress={() => router.push('/kelola/dashboard')}
            style={styles.ownerLink}>
            <AppText variant="link" tone="goldDeep">Dashboard</AppText>
          </Touchable>
        </View>
      ) : null}

      {/* Tombol pencarian: membuka layar Cari yang punya label field sendiri. */}
      <Touchable role="link" aria-label="Cari produk" onPress={() => router.push('/cari')}
        style={({ hovered }) => [styles.search, hovered && { borderColor: colors.mute }]}>
        <MagnifyingGlassIcon size={20} color={colors.mute} aria-hidden />
        <AppText variant="body" tone="mute">Cari gelang, strap, bag charm</AppText>
      </Touchable>

      {hasShowcase ? (
        <>
          {/* PRD P3: banner showcase bulan berjalan, lalu deret Unggulan dan Baru. */}
          <ShowcaseBanner showcase={sc!} lead={featured[0] ?? fresh[0]} ctaLabel="Lihat showcase" onPress={openShowcase} />
          {featured.length ? (
            <View style={styles.block}>
              <SectionHeader title="Produk unggulan" linkLabel={featured.length > ROW ? 'Lihat semua' : undefined}
                href={{ pathname: '/showcase/[month]', params: { month: sc!.month } }} />
              <ProductGrid products={featured.slice(0, ROW)} />
            </View>
          ) : null}
          {fresh.length ? (
            <View style={styles.block}>
              <SectionHeader title="Produk baru" linkLabel={fresh.length > ROW ? 'Lihat semua' : undefined}
                href={{ pathname: '/showcase/[month]', params: { month: sc!.month } }} />
              <ProductGrid products={fresh.slice(0, ROW)} />
            </View>
          ) : null}
          {/* PRD P1: halaman Tentang tetap bisa dibuka dari beranda; banner hijau sudah dipakai showcase. */}
          <Touchable role="link" aria-label="Tentang Mamaboen Crafts: cerita toko dan cara dibuat" onPress={() => router.push('/tentang')}
            style={({ hovered }) => [styles.about, hovered && { backgroundColor: '#FFFDF8' }]}>
            <StorefrontIcon size={24} color={colors.goldDeep} aria-hidden />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="cardName">{store.data?.headline ?? 'Kerajinan tangan, satu per satu.'}</AppText>
              <AppText variant="meta" tone="mute">Kenali cara Mamaboen membuat setiap karya</AppText>
            </View>
            <CaretRightIcon size={18} color={colors.mute} aria-hidden />
          </Touchable>
        </>
      ) : (
        <CollectionBanner
          title={store.data?.headline ?? 'Kerajinan tangan, satu per satu.'}
          subtitle="Kenali cara Mamaboen membuat setiap karya"
          image={storeImages['pembuat-mamaboen']}
          imageAlt="Pembuat Mamaboen menyimpul tali gelang"
          ctaLabel="Baca cerita toko"
          onPress={() => router.push('/tentang')}
        />
      )}

      <View style={styles.block}>
        {/* Tanpa showcase bulan ini, beranda menampilkan produk terbaru sebagai cadangan (PRD P3). */}
        <SectionHeader title={hasShowcase ? 'Semua produk' : 'Produk terbaru'} linkLabel="Cari semua" href="/cari" />
        {categories.data ? (
          <CategoryFilter categories={visibleCategories(categories.data, products.data)} value={category} onChange={setCategory} />
        ) : null}
        {products.isPending ? (
          <ProductGridSkeleton />
        ) : products.isError && !products.data ? (
          <QueryError error={products.error} onRetry={() => products.refetch()} />
        ) : (
          <FilteredProducts products={products.data ?? []} categories={categories.data ?? []}
            category={category} onReset={() => setCategory('semua')} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  brandMark: { width: 40, height: 40 },
  block: { gap: space.lg },
  search: {
    minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line,
    flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg,
  },
  about: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, backgroundColor: colors.paper,
    borderRadius: radius.card, paddingHorizontal: space.lg,
  },
  ownerNote: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  ownerLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.xs },
});
