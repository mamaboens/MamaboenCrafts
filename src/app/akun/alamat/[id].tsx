import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { useAddresses, useSaveAddress, type AddressInput } from '@/features/account/addresses';
import { RequireAuth } from '@/features/account/RequireAuth';
import { QueryError } from '@/features/catalog/QueryError';
import { isPhone } from '@/lib/format';
import { radius, space } from '@/theme/tokens';

type Errors = Partial<Record<keyof AddressInput | 'form', string>>;

const empty: AddressInput = { recipient: '', phone: '', street: '', city: '', postal_code: '', is_default: false };

function AddressEditor({ id, isNew, initial }: { id?: string; isNew: boolean; initial: AddressInput }) {
  const save = useSaveAddress();
  const [f, setF] = useState<AddressInput>(initial);
  const [errors, setErrors] = useState<Errors>({});

  const set = (k: keyof AddressInput) => (v: string | boolean) => {
    setF((s) => ({ ...s, [k]: v }));
    // Pesan error field hilang begitu field diubah, supaya yang tersisa hanya yang belum diperbaiki.
    setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  };

  const submit = () => {
    const e: Errors = {};
    if (f.recipient.trim().length < 2) e.recipient = 'Isi nama penerima.';
    if (!isPhone(f.phone)) e.phone = 'Nomor diawali 08 atau +628, 10 sampai 14 angka.';
    if (f.street.trim().length < 8) e.street = 'Isi alamat lengkap: jalan, nomor rumah, RT/RW, kelurahan.';
    if (f.city.trim().length < 3) e.city = 'Isi kota atau kabupaten.';
    if (!/^\d{5}$/.test(f.postal_code.trim())) e.postal_code = 'Kode pos 5 angka.';
    setErrors(e);
    if (Object.keys(e).length) return;
    save.mutate(
      { id: isNew ? undefined : id, input: { ...f, recipient: f.recipient.trim(), street: f.street.trim(), city: f.city.trim(), postal_code: f.postal_code.trim(), phone: f.phone.trim() } },
      { onSuccess: () => router.back(), onError: () => setErrors({ form: 'Alamat gagal disimpan. Periksa koneksi, lalu coba lagi.' }) },
    );
  };

  return (
    <Screen label={isNew ? 'Tambah alamat' : 'Ubah alamat'}>
      <PageHeader title={isNew ? 'Tambah alamat' : 'Ubah alamat'} fallback="/akun/alamat" />
      <View style={{ gap: space.lg }}>
        <TextField label="Nama penerima" value={f.recipient} onChangeText={set('recipient')} autoComplete="name" error={errors.recipient} />
        <TextField label="Nomor HP penerima" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" inputMode="tel"
          autoComplete="tel" placeholder="08xxxxxxxxxx" error={errors.phone} />
        <TextField label="Alamat lengkap" value={f.street} onChangeText={set('street')} multiline numberOfLines={3}
          autoComplete="street-address" error={errors.street} help="Jalan, nomor rumah, RT/RW, kelurahan, kecamatan." />
        <TextField label="Kota atau kabupaten" value={f.city} onChangeText={set('city')} error={errors.city} />
        <TextField label="Kode pos" value={f.postal_code} onChangeText={set('postal_code')} keyboardType="number-pad" inputMode="numeric"
          autoComplete="postal-code" maxLength={5} error={errors.postal_code} />
        <SwitchRow label="Jadikan alamat utama" hint="Dipilih otomatis saat checkout" value={f.is_default} onChange={set('is_default')} />
        {errors.form ? <AppText variant="body" tone="danger" role="alert">{errors.form}</AppText> : null}
        <Button label="Simpan alamat" onPress={submit} loading={save.isPending} full />
      </View>
    </Screen>
  );
}

function AddressForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'baru';
  const list = useAddresses();
  const title = isNew ? 'Tambah alamat' : 'Ubah alamat';

  if (list.isPending && !list.data) {
    return (
      <Screen label={title}>
        <PageHeader title={title} fallback="/akun/alamat" />
        <View aria-busy aria-label="Memuat alamat" style={{ height: 240, borderRadius: radius.card, backgroundColor: '#F1EADB' }} />
      </Screen>
    );
  }
  if (list.isError && !list.data) {
    return (
      <Screen label={title}>
        <PageHeader title={title} fallback="/akun/alamat" />
        <QueryError title="Alamat belum termuat" error={list.error} onRetry={() => list.refetch()} />
      </Screen>
    );
  }
  const existing = isNew ? undefined : list.data?.find((x) => x.id === id);
  if (!isNew && !existing) {
    return (
      <Screen label={title}>
        <PageHeader title={title} fallback="/akun/alamat" />
        <StateView kind="empty" title="Alamat tidak ditemukan" message="Alamat ini mungkin sudah dihapus."
          actionLabel="Kembali ke daftar alamat" onAction={() => router.replace('/akun/alamat')} />
      </Screen>
    );
  }
  const initial: AddressInput = existing
    ? { recipient: existing.recipient, phone: existing.phone, street: existing.street, city: existing.city, postal_code: existing.postal_code, is_default: existing.is_default }
    : { ...empty, is_default: (list.data?.length ?? 0) === 0 };

  return <AddressEditor key={id} id={id} isNew={isNew} initial={initial} />;
}

export default function AddressFormScreen() {
  return <RequireAuth><AddressForm /></RequireAuth>;
}
