import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PlusIcon, TruckIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { StatusPill } from '@/components/StatusPill';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import type { ShippingRate } from '@/data/types';
import { QueryError } from '@/features/catalog/QueryError';
import {
  orderError,
  useDeleteShippingRate,
  useOwnerShippingRates,
  useSaveShippingRate,
} from '@/features/orders/api';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

const digits = (t: string) => t.replace(/\D/g, '');

function RateEditor({ rate, onClose, onSaved }: {
  rate: ShippingRate | null;
  onClose: () => void;
  onSaved: (m: string) => void;
}) {
  const save = useSaveShippingRate();
  const del = useDeleteShippingRate();
  const [zone, setZone] = useState(rate?.zone ?? '');
  const [courier, setCourier] = useState(rate?.courier ?? '');
  const [service, setService] = useState(rate?.service ?? '');
  const [price, setPrice] = useState(rate ? String(rate.price) : '');
  const [eta, setEta] = useState(rate?.etaDays ?? '');
  const [isActive, setIsActive] = useState(rate?.isActive ?? true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);

  const submit = () => {
    if (zone.trim().length < 2) return setError('Isi wilayah tujuan, misalnya Jabodetabek.');
    if (courier.trim().length < 2) return setError('Isi nama kurir, misalnya JNE atau J&T.');
    if (service.trim().length < 2) return setError('Isi jenis layanan, misalnya REG atau YES.');
    if (!/^\d+$/.test(price)) return setError('Isi tarif ongkos kirim dalam rupiah (0 atau lebih).');
    setError('');
    save.mutate(
      {
        id: rate?.id,
        zone: zone.trim(),
        courier: courier.trim(),
        service: service.trim(),
        price: Number(price),
        eta_days: eta.trim() || null,
        is_active: isActive,
      },
      {
        onSuccess: () => onSaved(`Tarif ${courier.trim()} ${service.trim()} (${zone.trim()}) tersimpan.`),
        onError: (e) => setError(orderError(e, 'Tarif gagal disimpan. Periksa koneksi, lalu coba lagi.')),
      },
    );
  };

  return (
    <View style={styles.editor} role="group" aria-label={rate ? `Ubah tarif ${rate.courier} ${rate.service}` : 'Tarif pengiriman baru'}>
      <TextField label="Wilayah tujuan" value={zone} onChangeText={(t) => { setZone(t); setError(''); }} maxLength={60}
        placeholder="Contoh: Jabodetabek" />
      <TextField label="Kurir" value={courier} onChangeText={(t) => { setCourier(t); setError(''); }} maxLength={40}
        placeholder="Contoh: JNE, J&T, SiCepat" />
      <TextField label="Layanan" value={service} onChangeText={(t) => { setService(t); setError(''); }} maxLength={40}
        placeholder="Contoh: REG, Ekonomi, Instant" />
      <TextField label="Tarif (Rp)" value={price} onChangeText={(t) => { setPrice(digits(t)); setError(''); }}
        inputMode="numeric" keyboardType="number-pad" maxLength={7}
        help={price !== '' ? `Tampil sebagai ${formatRupiah(Number(price))}` : 'Angka saja, tanpa titik.'} />
      <TextField label="Estimasi tiba (opsional)" value={eta} onChangeText={setEta} maxLength={40}
        placeholder="Contoh: 2-3 hari" />
      <SwitchRow label="Tersedia saat checkout" hint={isActive ? 'Pelanggan bisa memilih tarif ini' : 'Disembunyikan dari checkout'}
        value={isActive} onChange={setIsActive} />
      {error ? <AppText variant="meta" tone="danger" role="alert">{error}</AppText> : null}
      <View style={styles.row}>
        <Button label="Batal" kind="secondary" compact onPress={onClose} />
        <Button label="Simpan tarif" compact loading={save.isPending} onPress={submit} />
      </View>
      {rate ? (
        confirm ? (
          <View style={{ gap: space.sm }} role="alert">
            <AppText variant="body">Hapus tarif {rate.courier} {rate.service} ({rate.zone})? Jika sudah dipakai pesanan lama, lebih baik nonaktifkan saja.</AppText>
            <View style={styles.row}>
              <Button label="Batal" kind="secondary" compact onPress={() => setConfirm(false)} />
              <Button label="Ya, hapus" kind="secondary" compact loading={del.isPending}
                onPress={() => del.mutate(rate.id, {
                  onSuccess: () => onSaved('Tarif pengiriman dihapus.'),
                  onError: (e) => { setConfirm(false); setError(orderError(e, 'Tarif gagal dihapus.')); },
                })} />
            </View>
          </View>
        ) : (
          <Button label="Hapus tarif" kind="secondary" compact onPress={() => setConfirm(true)} style={{ alignSelf: 'flex-start' }} />
        )
      ) : null}
    </View>
  );
}

function ShippingRatesContent() {
  const q = useOwnerShippingRates();
  const [open, setOpen] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const list = q.data ?? [];

  return (
    <Screen label="Kelola tarif pengiriman" refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }}>
      <PageHeader title="Tarif pengiriman" fallback="/akun" />
      <AppText variant="body" tone="mute">Tarif aktif tampil sebagai pilihan kurir saat pelanggan melakukan checkout.</AppText>
      <AppText variant="meta" tone="success" aria-live="polite" style={!status && styles.hidden}>{status}</AppText>

      {q.isPending && !q.data ? (
        <View style={styles.skeleton} aria-busy aria-label="Memuat tarif pengiriman" />
      ) : q.isError && !q.data ? (
        <QueryError title="Tarif pengiriman belum termuat" error={q.error} onRetry={() => { q.refetch(); }} />
      ) : (
        <View style={{ gap: space.md }}>
          {list.length === 0 && open !== 'baru' ? (
            <StateView kind="empty" icon={<TruckIcon size={28} color={colors.goldDeep} />} title="Belum ada tarif pengiriman"
              message="Tambahkan minimal satu pilihan kurir dan tarif ongkos kirim supaya pelanggan bisa checkout."
              actionLabel="Tambah tarif" onAction={() => { setOpen('baru'); setStatus(''); }} />
          ) : null}

          {list.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={styles.head}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="cardName">{r.courier} {r.service}</AppText>
                  <AppText variant="meta" tone="mute">
                    {r.zone}{r.etaDays ? ` · ${r.etaDays}` : ''}
                  </AppText>
                </View>
                <AppText variant="price" tone="goldDeep">{formatRupiah(r.price)}</AppText>
              </View>
              {!r.isActive ? <StatusPill label="Nonaktif" /> : null}
              {open === r.id ? (
                <RateEditor rate={r} onClose={() => setOpen(null)} onSaved={(m) => { setOpen(null); setStatus(m); }} />
              ) : (
                <Button label="Ubah" kind="secondary" compact onPress={() => { setOpen(r.id); setStatus(''); }}
                  style={{ alignSelf: 'flex-start' }} />
              )}
            </View>
          ))}

          {open === 'baru' ? (
            <View style={styles.card}>
              <AppText variant="cardName" role="heading" aria-level={2}>Tarif baru</AppText>
              <RateEditor rate={null} onClose={() => setOpen(null)} onSaved={(m) => { setOpen(null); setStatus(m); }} />
            </View>
          ) : list.length > 0 ? (
            <Button label="Tambah tarif pengiriman" kind="secondary" icon={<PlusIcon size={16} color={colors.ink} />}
              onPress={() => { setOpen('baru'); setStatus(''); }} full />
          ) : null}
        </View>
      )}
    </Screen>
  );
}

export default function OwnerShippingRatesScreen() {
  return <RequireOwner><ShippingRatesContent /></RequireOwner>;
}

const styles = StyleSheet.create({
  hidden: { height: 0, overflow: 'hidden' },
  skeleton: { height: 200, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md },
  editor: { gap: space.md },
  row: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
});
