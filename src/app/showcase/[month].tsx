import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { TextLink } from '@/components/TextLink';
import { storeImage } from '@/data/images';
import { useProducts } from '@/features/catalog/api';
import { ProductGrid, ProductGridSkeleton } from '@/features/catalog/ProductGrid';
import { QueryError } from '@/features/catalog/QueryError';
import { pickProducts, usePublicShowcases } from '@/features/showcase/api';
import { currentMonth, monthLabel } from '@/lib/month';
import { colors, radius, space } from '@/theme/tokens';
import { Image } from 'expo-image';

export default function ShowcaseScreen() {
  const { month } = useLocalSearchParams<{ month: string }>();
  const showcases = usePublicShowcases();
  const products = useProducts();
  const s = showcases.data?.find((x) => x.month === month);
  const isNow = month === currentMonth();
  const label = /^\d{4}-\d{2}$/.test(month ?? '') ? monthLabel(month) : 'Showcase';

  const featured = s ? pickProducts(s.featured, products.data) : [];
  const fresh = s ? pickProducts(s.fresh, products.data) : [];
  const banner = storeImage(s?.bannerPath);

  return (
    <Screen label={`Showcase ${label}`}>
      <PageHeader title={`Showcase ${label}`} />

      {showcases.isPending || products.isPending ? (
        <ProductGridSkeleton />
      ) : (showcases.isError && !showcases.data) || (products.isError && !products.data) ? (
        <QueryError title="Showcase belum termuat" error={showcases.error ?? products.error}
          onRetry={() => { showcases.refetch(); products.refetch(); }} />
      ) : !s ? (
        <StateView kind="empty" title={`Belum ada showcase ${label}`}
          message="Showcase bulan ini belum dipajang. Sementara itu, lihat produk terbaru di beranda."
          actionLabel="Ke beranda" onAction={() => router.replace('/')} />
      ) : (
        <>
          <View style={styles.intro}>
            {banner ? <Image source={banner} style={styles.banner} contentFit="cover" accessibilityLabel={`Banner ${s.theme}`} /> : null}
            <View style={styles.introText}>
              <AppText variant="meta" tone="ivory" style={{ opacity: 0.85 }}>{isNow ? 'Showcase bulan ini' : `Arsip ${label}`}</AppText>
              <AppText variant="productTitle" tone="ivory" style={styles.theme}>{s.theme}</AppText>
              {s.description ? <AppText variant="body" tone="ivory" style={{ opacity: 0.9 }}>{s.description}</AppText> : null}
            </View>
          </View>

          {featured.length ? (
            <View style={styles.block}>
              <AppText variant="section" role="heading" aria-level={2}>Produk unggulan</AppText>
              <ProductGrid products={featured} newSlugs={isNow ? fresh.map((p) => p.slug) : []} />
            </View>
          ) : null}
          {fresh.length ? (
            <View style={styles.block}>
              <AppText variant="section" role="heading" aria-level={2}>Produk baru</AppText>
              <ProductGrid products={fresh} newSlugs={isNow ? fresh.map((p) => p.slug) : []} />
            </View>
          ) : null}
          {!featured.length && !fresh.length ? (
            <StateView kind="empty" title="Produk showcase sudah tidak dijual"
              message="Produk yang dipajang bulan itu sudah ditarik dari toko. Lihat produk lain di beranda."
              actionLabel="Ke beranda" onAction={() => router.replace('/')} />
          ) : null}

          <TextLink href="/showcase" label="Lihat showcase bulan-bulan sebelumnya" />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { backgroundColor: colors.forest, borderRadius: radius.banner, overflow: 'hidden' },
  banner: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.sand },
  introText: { padding: space.xl, gap: space.sm },
  theme: { fontFamily: 'PlusJakartaSans_400Regular' },
  block: { gap: space.lg },
});
