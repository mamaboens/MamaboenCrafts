import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { BuyBar } from '@/components/BuyBar';
import { IconButton } from '@/components/IconButton';
import { CaretLeftIcon, HeartIcon } from '@/components/icons';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { TextLink } from '@/components/TextLink';
import { Touchable } from '@/components/Touchable';
import { VariantPicker } from '@/components/VariantPicker';
import { useAuth } from '@/features/auth/AuthProvider';
import { lineFor, useCart } from '@/features/cart/store';
import { useProduct } from '@/features/catalog/api';
import { QueryError } from '@/features/catalog/QueryError';
import { colors, radius, space } from '@/theme/tokens';

export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <ProductDetailContent key={slug} slug={slug} />;
}

function ProductDetailContent({ slug }: { slug: string }) {
  const { data: product, isPending, isError, error, refetch } = useProduct(slug);
  const { role } = useAuth();
  const add = useCart((s) => s.add);
  const liked = useCart((s) => s.liked.includes(slug));
  const toggleLike = useCart((s) => s.toggleLike);
  const [variant, setVariant] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [photo, setPhoto] = useState(0);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (isPending) {
    return (
      <Screen label="Memuat produk">
        <View style={[styles.photoWrap, styles.skeleton]} aria-busy aria-label="Memuat produk" />
      </Screen>
    );
  }
  if (isError && !product) {
    return <Screen label="Produk gagal dimuat"><QueryError title="Produk belum termuat" error={error} onRetry={() => refetch()} /></Screen>;
  }
  if (!product) {
    return (
      <Screen label="Produk tidak ditemukan">
        <StateView kind="error" title="Produk tidak ditemukan"
          message="Tautan ini mungkin sudah lama atau produknya sedang tidak dijual."
          actionLabel="Lihat semua kategori" onAction={() => router.replace('/kategori')} />
      </Screen>
    );
  }

  const chosen = product.variants.find((v) => v.label === variant) ?? null;
  const isOwner = role === 'owner';
  const gallery = product.gallery?.length ? product.gallery : [product.detailImage];
  const shown = gallery[Math.min(photo, gallery.length - 1)];

  return (
    <Screen
      label={product.name}
      footer={isOwner ? undefined : (
        <View style={{ gap: space.sm }}>
          <AppText variant="meta" tone="success" aria-live="polite" style={!status && { height: 0 }}>{status}</AppText>
          <BuyBar
            price={chosen?.price ?? null}
            disabled={!chosen || chosen.stock === 0}
            disabledReason="Pilih warna dulu"
            onAdd={() => {
              if (!chosen) return;
              const ok = add(lineFor(product, chosen));
              setStatus(ok ? `${chosen.label} masuk keranjang.` : `Stok ${chosen.label} tinggal ${chosen.stock}, semuanya sudah di keranjang.`);
            }}
          />
        </View>
      )}
    >
      <View style={styles.photoWrap}>
        <Image source={shown} style={styles.photo} contentFit="cover" priority="high"
          accessibilityLabel={gallery.length > 1 ? `Foto ${photo + 1} dari ${gallery.length}, ${product.name}` : `Foto ${product.name}`} />
        <View style={styles.topBar}>
          <IconButton label="Kembali" onPress={back} elevated><CaretLeftIcon size={20} color={colors.ink} /></IconButton>
          <IconButton label={liked ? 'Hapus dari favorit' : 'Simpan ke favorit'} pressed={liked} onPress={() => toggleLike(product.slug)} elevated>
            <HeartIcon size={20} weight={liked ? 'fill' : 'regular'} color={liked ? colors.heart : colors.ink} />
          </IconButton>
        </View>
      </View>

      {gallery.length > 1 ? (
        <View style={styles.thumbs} role="tablist" aria-label="Foto produk">
          {gallery.map((g, i) => (
            <Touchable key={i} role="tab" aria-selected={i === photo} aria-label={`Foto ${i + 1} dari ${gallery.length}`}
              onPress={() => setPhoto(i)} style={[styles.thumb, i === photo && styles.thumbOn]}>
              <Image source={g} style={styles.photo} contentFit="cover" accessibilityLabel="" />
            </Touchable>
          ))}
        </View>
      ) : null}

      <View style={{ gap: space.xs }}>
        <AppText variant="productTitle" role="heading" aria-level={1}>{product.name}</AppText>
        <AppText variant="meta" tone="mute">
          {product.variants.length} pilihan warna
          {product.categoryName && product.categoryName !== product.name ? `, ${product.categoryName}` : ''}
        </AppText>
      </View>

      <VariantPicker variants={product.variants} selected={variant} onSelect={setVariant} />

      <View style={{ gap: space.sm }}>
        <AppText variant="body">{product.description}</AppText>
        <AppText variant="meta" tone="mute">Bahan: {product.material}</AppText>
        {isOwner ? (
          <>
            <AppText variant="meta" tone="mute">Kamu masuk sebagai pemilik toko, jadi tombol beli disembunyikan.</AppText>
            {product.id ? <TextLink href={{ pathname: '/kelola/produk/[id]', params: { id: product.id } }} label="Ubah produk ini" /> : null}
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoWrap: { aspectRatio: 4 / 5, borderRadius: radius.banner, overflow: 'hidden', backgroundColor: colors.sand },
  skeleton: { backgroundColor: '#F1EADB' },
  photo: { width: '100%', height: '100%' },
  thumbs: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', marginTop: -space.md },
  thumb: { width: 56, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.sand, borderWidth: 2, borderColor: 'transparent' },
  // Foto aktif ditandai bingkai 2px; foto lain tanpa bingkai (penanda bentuk, bukan hanya warna).
  thumbOn: { borderColor: colors.ink },
  topBar: { position: 'absolute', top: space.md, left: space.md, right: space.md, flexDirection: 'row', justifyContent: 'space-between' },
});
