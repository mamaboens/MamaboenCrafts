import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { CheckIcon, MapPinIcon, PlusIcon, TruckIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { TextField } from '@/components/TextField';
import { Touchable } from '@/components/Touchable';
import { useAddresses } from '@/features/account/addresses';
import { RequireAuth } from '@/features/account/RequireAuth';
import { useAuth } from '@/features/auth/AuthProvider';
import { cartTotal, useCart } from '@/features/cart/store';
import { QueryError } from '@/features/catalog/QueryError';
import { orderError, usePlaceOrder, useShippingRates } from '@/features/orders/api';
import { formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

function CheckoutContent() {
  const { role } = useAuth();
  const lines = useCart((s) => s.lines);
  const addresses = useAddresses();
  const rates = useShippingRates();
  const place = usePlaceOrder();

  const [pickedAddress, setPickedAddress] = useState<string | null>(null);
  const [pickedRate, setPickedRate] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  if (role === 'owner') {
    return (
      <Screen label="Checkout">
        <PageHeader title="Checkout" fallback="/" />
        <StateView kind="empty" title="Khusus akun pelanggan"
          message="Akun pemilik toko tidak dipakai untuk membuat pesanan."
          actionLabel="Kembali ke beranda" onAction={() => router.replace('/')} />
      </Screen>
    );
  }

  if (lines.length === 0) {
    return (
      <Screen label="Checkout">
        <PageHeader title="Checkout" fallback="/keranjang" />
        <StateView kind="empty" title="Keranjang masih kosong"
          message="Tambahkan produk ke keranjang sebelum melanjutkan ke checkout."
          actionLabel="Lihat kategori" onAction={() => router.replace('/kategori')} />
      </Screen>
    );
  }

  const addrList = addresses.data ?? [];
  const rateList = rates.data ?? [];
  const selectedAddressId = pickedAddress && addrList.some((a) => a.id === pickedAddress)
    ? pickedAddress
    : (addrList.find((a) => a.is_default)?.id ?? addrList[0]?.id ?? null);
  const selectedRate = rateList.find((r) => r.id === pickedRate) ?? rateList[0] ?? null;

  const subtotal = cartTotal(lines);
  const shippingCost = selectedRate?.price ?? 0;
  const total = subtotal + shippingCost;

  const submit = () => {
    setFormError('');
    if (!selectedAddressId) {
      setFormError('Pilih atau tambahkan alamat pengiriman terlebih dahulu.');
      return;
    }
    if (!selectedRate) {
      setFormError('Pilih layanan pengiriman terlebih dahulu.');
      return;
    }
    place.mutate(
      { lines, addressId: selectedAddressId, shippingRateId: selectedRate.id, note },
      {
        onSuccess: (order) => {
          router.replace({ pathname: '/pesanan/[id]', params: { id: order.id, baru: '1' } } as Href);
        },
        onError: (err) => {
          setFormError(orderError(err, 'Pesanan gagal dibuat. Periksa koneksi dan ketersediaan stok, lalu coba lagi.'));
        },
      },
    );
  };

  return (
    <Screen label="Checkout">
      <PageHeader title="Checkout" fallback="/keranjang" />

      {/* Alamat pengiriman */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AppText variant="section" role="heading" aria-level={2}>Alamat pengiriman</AppText>
          <Button label="Tambah" kind="secondary" compact icon={<PlusIcon size={14} color={colors.ink} />}
            onPress={() => router.push({ pathname: '/akun/alamat/[id]', params: { id: 'baru' } })} />
        </View>
        {addresses.isPending ? (
          <View style={styles.skeleton} aria-busy aria-label="Memuat alamat" />
        ) : addresses.isError ? (
          <QueryError title="Alamat belum termuat" error={addresses.error} onRetry={() => { addresses.refetch(); }} />
        ) : addrList.length === 0 ? (
          <StateView kind="empty" icon={<MapPinIcon size={28} color={colors.goldDeep} />} title="Belum ada alamat"
            message="Tambahkan alamat tujuan pengiriman untuk melanjutkan checkout."
            actionLabel="Tambah alamat" onAction={() => router.push({ pathname: '/akun/alamat/[id]', params: { id: 'baru' } })} />
        ) : (
          <View style={{ gap: space.sm }} role="radiogroup" aria-label="Pilih alamat pengiriman">
            {addrList.map((a) => {
              const on = a.id === selectedAddressId;
              return (
                <Touchable key={a.id} role="radio" aria-checked={on}
                  aria-label={`${a.recipient}, ${a.street}, ${a.city} ${a.postal_code}`}
                  onPress={() => { setPickedAddress(a.id); setFormError(''); }}
                  style={({ hovered }) => [styles.optionCard, on && styles.optionOn, hovered && styles.optionHover]}>
                  <View style={styles.optionTop}>
                    <View style={[styles.radioDot, on && styles.radioDotOn]} aria-hidden>
                      {on ? <CheckIcon size={12} color={colors.night} /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="cardName">{a.recipient}</AppText>
                      <AppText variant="meta" tone="mute">{a.phone}</AppText>
                      <AppText variant="body" tone="mute">{a.street}, {a.city} {a.postal_code}</AppText>
                    </View>
                  </View>
                </Touchable>
              );
            })}
          </View>
        )}
      </View>

      {/* Layanan pengiriman */}
      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Layanan pengiriman</AppText>
        {rates.isPending ? (
          <View style={styles.skeleton} aria-busy aria-label="Memuat layanan pengiriman" />
        ) : rates.isError ? (
          <QueryError title="Ongkos kirim belum termuat" error={rates.error} onRetry={() => { rates.refetch(); }} />
        ) : rateList.length === 0 ? (
          <StateView kind="empty" icon={<TruckIcon size={28} color={colors.goldDeep} />} title="Tarif pengiriman belum tersedia"
            message="Pemilik toko belum menambahkan tarif pengiriman. Hubungi toko lewat halaman Tentang."
            actionLabel="Buka halaman Tentang" onAction={() => router.push('/tentang')} />
        ) : (
          <View style={{ gap: space.sm }} role="radiogroup" aria-label="Pilih layanan pengiriman">
            {rateList.map((r) => {
              const on = r.id === selectedRate?.id;
              return (
                <Touchable key={r.id} role="radio" aria-checked={on}
                  aria-label={`${r.courier} ${r.service}, ${r.zone}, ${formatRupiah(r.price)}`}
                  onPress={() => { setPickedRate(r.id); setFormError(''); }}
                  style={({ hovered }) => [styles.optionCard, on && styles.optionOn, hovered && styles.optionHover]}>
                  <View style={styles.optionTop}>
                    <View style={[styles.radioDot, on && styles.radioDotOn]} aria-hidden>
                      {on ? <CheckIcon size={12} color={colors.night} /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="cardName">{r.courier} {r.service}</AppText>
                      <AppText variant="meta" tone="mute">
                        {r.zone}{r.etaDays ? ` · Estimasi ${r.etaDays}` : ''}
                      </AppText>
                    </View>
                    <AppText variant="price" tone="goldDeep">{formatRupiah(r.price)}</AppText>
                  </View>
                </Touchable>
              );
            })}
          </View>
        )}
      </View>

      {/* Catatan */}
      <View style={styles.section}>
        <TextField label="Catatan untuk toko (opsional)" value={note} onChangeText={setNote}
          multiline numberOfLines={3} maxLength={240}
          placeholder="Misalnya: bungkus kado, atau kartu ucapan" />
      </View>

      {/* Ringkasan pesanan */}
      <View style={styles.summaryCard}>
        <AppText variant="cardName" role="heading" aria-level={2}>Ringkasan pesanan</AppText>
        <View style={{ gap: space.sm }}>
          {lines.map((l) => (
            <View key={l.key} style={styles.sumRow}>
              <View style={{ flex: 1 }}>
                <AppText variant="body">{l.name}</AppText>
                <AppText variant="meta" tone="mute">{l.variant} · {l.quantity} pcs</AppText>
              </View>
              <AppText variant="price">{formatRupiah(l.price * l.quantity)}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.divider} />
        <View style={styles.sumRow}>
          <AppText variant="body" tone="mute">Subtotal</AppText>
          <AppText variant="body">{formatRupiah(subtotal)}</AppText>
        </View>
        <View style={styles.sumRow}>
          <AppText variant="body" tone="mute">Ongkos kirim</AppText>
          <AppText variant="body">{selectedRate ? formatRupiah(shippingCost) : 'Pilih kurir dulu'}</AppText>
        </View>
        <View style={[styles.sumRow, styles.totalFinal]}>
          <AppText variant="cardName">Total bayar</AppText>
          <AppText variant="priceDisplay" style={styles.totalValue}>{formatRupiah(total)}</AppText>
        </View>
        <AppText variant="meta" tone="mute">
          Pembayaran melalui transfer bank. Stok dikunci selama 24 jam setelah pesanan dibuat.
        </AppText>
      </View>

      {formError ? <AppText variant="body" tone="danger" role="alert">{formError}</AppText> : null}

      <Button
        label="Buat pesanan"
        onPress={submit}
        loading={place.isPending}
        disabled={!selectedAddressId || !selectedRate}
        full
      />
    </Screen>
  );
}

export default function CheckoutScreen() {
  return <RequireAuth><CheckoutContent /></RequireAuth>;
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  skeleton: { height: 110, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  optionCard: {
    backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg,
    borderWidth: 1.5, borderColor: colors.line,
  },
  optionOn: { borderColor: colors.gold, backgroundColor: '#FFFDF8' },
  optionHover: { backgroundColor: '#FFFDF8' },
  optionTop: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  radioDot: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.field,
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  radioDotOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  summaryCard: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md },
  divider: { height: 1, backgroundColor: colors.line },
  totalFinal: { paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.line },
  totalValue: { fontSize: 26, lineHeight: 32, color: colors.goldDeep },
});
