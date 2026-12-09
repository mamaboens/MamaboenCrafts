import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { TrashIcon } from '@/components/icons';
import { QuantityStepper } from '@/components/QuantityStepper';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { useAuth } from '@/features/auth/AuthProvider';
import { cartTotal, useCart } from '@/features/cart/store';
import { useProducts } from '@/features/catalog/api';
import { TabNav } from '@/features/nav/TabNav';
import { formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

export default function CartScreen() {
  const { session, role } = useAuth();
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const products = useProducts();

  /** Stok terbaru dari server; bila belum termuat, batas 99. */
  const maxFor = (key: string) => {
    for (const p of products.data ?? []) {
      const v = p.variants.find((x) => (x.id ?? `${p.slug}:${x.label}`) === key);
      if (v) return v.stock;
    }
    return products.data ? 0 : 99;
  };

  const hasOver = Boolean(products.data && lines.some((l) => l.quantity > maxFor(l.key)));
  const isOwner = role === 'owner';

  const startCheckout = () => {
    if (hasOver || isOwner) return;
    if (!session) {
      router.push({ pathname: '/masuk', params: { next: '/checkout' } } as Href);
      return;
    }
    router.push('/checkout' as Href);
  };

  return (
    <Screen label="Keranjang" footer={<TabNav />}>
      <AppText variant="greeting" role="heading" aria-level={1}>Keranjang</AppText>

      {lines.length === 0 ? (
        <StateView kind="empty" title="Keranjang masih kosong"
          message="Pilih warna di halaman produk, lalu tekan Tambah ke Keranjang."
          actionLabel="Lihat kategori" onAction={() => router.navigate('/kategori')} />
      ) : (
        <>
          <View style={{ gap: space.md }}>
            {lines.map((l) => {
              const max = maxFor(l.key);
              const over = products.data && l.quantity > max;
              return (
                <View key={l.key} style={styles.line}>
                  <View style={styles.lineTop}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="cardName">{l.name}</AppText>
                      <AppText variant="meta" tone="mute">{l.variant}</AppText>
                      <AppText variant="price" tone="goldDeep">{formatRupiah(l.price)}</AppText>
                    </View>
                    <IconButton label={`Hapus ${l.name} ${l.variant} dari keranjang`} tone="outline" size={40}
                      onPress={() => remove(l.key)}>
                      <TrashIcon size={18} color={colors.ink} />
                    </IconButton>
                  </View>
                  <View style={styles.lineBottom}>
                    <QuantityStepper value={l.quantity} min={1} max={Math.max(max, 1)} itemName={`${l.name} ${l.variant}`}
                      onChange={(n) => setQuantity(l.key, n)} />
                    <AppText variant="price">{formatRupiah(l.price * l.quantity)}</AppText>
                  </View>
                  {over ? (
                    <AppText variant="meta" tone="danger" role="alert">
                      {max === 0 ? 'Warna ini sudah habis. Hapus dari keranjang.' : `Stok tinggal ${max}. Kurangi jumlahnya.`}
                    </AppText>
                  ) : null}
                </View>
              );
            })}
          </View>

          <View style={styles.summary}>
            <View style={styles.totalRow}>
              <AppText variant="body">Subtotal</AppText>
              <AppText variant="priceDisplay" style={{ fontSize: 24, lineHeight: 30 }}>{formatRupiah(cartTotal(lines))}</AppText>
            </View>
            <AppText variant="meta" tone="mute">Ongkos kirim dipilih di halaman checkout.</AppText>
            <Button
              label={session ? 'Lanjut ke checkout' : 'Masuk untuk checkout'}
              onPress={startCheckout}
              disabled={hasOver || isOwner}
              full
              accessibilityHint={hasOver ? 'Sesuaikan jumlah barang dengan stok yang tersedia dulu' : undefined}
            />
            {hasOver ? (
              <AppText variant="meta" tone="danger" role="alert">
                Ada barang yang melebihi stok tersedia. Kurangi atau hapus dulu sebelum checkout.
              </AppText>
            ) : isOwner ? (
              <AppText variant="meta" tone="mute" center>Akun pemilik toko tidak dipakai untuk berbelanja.</AppText>
            ) : !session ? (
              <AppText variant="meta" tone="mute" center>Keranjang tetap tersimpan saat kamu masuk atau mendaftar.</AppText>
            ) : null}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  lineTop: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  lineBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summary: { gap: space.sm, paddingTop: space.sm },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
});
