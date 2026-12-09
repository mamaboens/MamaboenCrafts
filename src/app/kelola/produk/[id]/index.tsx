import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { IconButton } from '@/components/IconButton';
import { PlusIcon, TrashIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { productImage } from '@/data/images';
import type { Category } from '@/data/types';
import { useCategories } from '@/features/catalog/api';
import { QueryError } from '@/features/catalog/QueryError';
import {
  ownerError, removeUploads, useDeleteProduct, useOwnerProducts, useSaveProduct, type OwnerProduct,
} from '@/features/owner/api';
import { PhotoGrid } from '@/features/owner/PhotoGrid';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

type VariantDraft = { key: string; id?: string; label: string; price: string; stock: string; current?: number; reserved?: number };
type Draft = {
  name: string; categoryId: string; material: string; description: string; isActive: boolean;
  threshold: string; images: string[]; variants: VariantDraft[];
};
type Errors = Record<string, string | undefined>;

let seq = 0;
const newVariant = (): VariantDraft => ({ key: `n${++seq}`, label: '', price: '', stock: '0' });

function fromProduct(p: OwnerProduct): Draft {
  return {
    name: p.name, categoryId: p.categoryId, material: p.material, description: p.description, isActive: p.isActive,
    threshold: String(p.lowStockThreshold), images: p.images,
    variants: p.variants.map((v) => ({ key: v.id, id: v.id, label: v.label, price: String(v.price), stock: '', current: v.stock, reserved: v.reserved })),
  };
}

const digits = (t: string) => t.replace(/\D/g, '');

function ProductFormBody({ id, isNew, initial, existing, cats }: {
  id: string; isNew: boolean; initial: Draft; existing?: OwnerProduct; cats: Category[];
}) {
  const save = useSaveProduct();
  const del = useDeleteProduct();
  const [f, setF] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const originalImages = existing?.images ?? [];
  const title = isNew ? 'Tambah produk' : 'Ubah produk';

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => (e[k] || e.form ? { ...e, [k]: undefined, form: undefined } : e));
  };
  const setVariant = (key: string, patch: Partial<VariantDraft>) => {
    setF((s) => ({ ...s, variants: s.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)) }));
    setErrors((e) => ({ ...e, [`${key}.label`]: undefined, [`${key}.price`]: undefined, variants: undefined, form: undefined }));
  };

  const submit = () => {
    const e: Errors = {};
    if (f.name.trim().length < 3) e.name = 'Isi nama produk, minimal 3 huruf.';
    if (!f.categoryId) e.categoryId = 'Pilih kategori.';
    if (f.images.length === 0) e.images = 'Tambahkan minimal satu foto. Foto pertama tampil di katalog.';
    if (!/^\d+$/.test(f.threshold)) e.threshold = 'Isi angka 0 atau lebih.';
    if (f.variants.length === 0) e.variants = 'Tambahkan minimal satu varian.';
    const labels = new Set<string>();
    f.variants.forEach((v) => {
      const l = v.label.trim().toLowerCase();
      if (!l) e[`${v.key}.label`] = 'Isi nama varian, misalnya warna.';
      else if (labels.has(l)) e[`${v.key}.label`] = 'Nama varian sudah dipakai di produk ini.';
      labels.add(l);
      if (!(Number(v.price) > 0)) e[`${v.key}.price`] = 'Isi harga dalam rupiah, lebih dari 0.';
    });
    setErrors(e);
    if (Object.values(e).some(Boolean)) {
      setErrors({ ...e, form: 'Ada isian yang perlu diperbaiki. Pesannya tertulis di bawah setiap isian tersebut.' });
      return;
    }
    save.mutate(
      {
        id: isNew ? undefined : id,
        name: f.name.trim(), category_id: f.categoryId, material: f.material.trim(), description: f.description.trim(),
        is_active: f.isActive, low_stock_threshold: Number(f.threshold), images: f.images,
        variants: f.variants.map((v) => ({
          id: v.id, label: v.label.trim(), price: Number(v.price), initial_stock: v.id ? undefined : Number(v.stock || 0),
        })),
      },
      {
        onSuccess: () => {
          removeUploads('product-images', originalImages.filter((x) => !f.images.includes(x)));
          router.replace('/kelola/produk');
        },
        onError: (err) => setErrors({ form: ownerError(err, 'Produk gagal disimpan. Periksa koneksi, lalu coba lagi.') }),
      },
    );
  };

  return (
    <Screen label={title}>
      <PageHeader title={title} fallback="/kelola/produk" />

      {existing?.needsRightsCheck ? (
        <View style={styles.note} role="note">
          <AppText variant="body">
            Produk ini memakai karakter milik pihak lain dan sudah ditarik dari toko. Biarkan nonaktif, atau hapus bila tidak dijual lagi.
          </AppText>
        </View>
      ) : null}

      <View style={styles.section}>
        <PhotoGrid label="Foto produk" paths={f.images} onChange={(v) => set('images', v)} max={6} bucket="product-images"
          folder={isNew ? 'baru' : id} resolve={(p) => productImage(p, 'card')} itemName={f.name || 'produk'}
          help="Maksimal 6 foto. Foto utama tampil di katalog; pakai latar hangat dan cahaya alami." />
        {errors.images ? <AppText variant="meta" tone="danger" role="alert">{errors.images}</AppText> : null}
      </View>

      <View style={styles.section}>
        <TextField label="Nama produk" value={f.name} onChangeText={(t) => set('name', t)} maxLength={80} error={errors.name}
          placeholder="Contoh: Gelang Bunga Pastel" />
        <View style={{ gap: space.sm }}>
          <AppText variant="link" nativeID="kategori-label">Kategori</AppText>
          <View role="radiogroup" aria-labelledby="kategori-label" style={styles.chips}>
            {cats.map((c) => (
              <Chip key={c.id} kind="option" label={c.name} selected={f.categoryId === c.id} onPress={() => set('categoryId', c.id!)} />
            ))}
          </View>
          {errors.categoryId ? <AppText variant="meta" tone="danger" role="alert">{errors.categoryId}</AppText> : null}
        </View>
        <TextField label="Bahan" value={f.material} onChangeText={(t) => set('material', t)} maxLength={160}
          help="Tampil di detail produk, misalnya: manik kaca, mutiara sintetis, kait lobster." />
        <TextField label="Deskripsi" value={f.description} onChangeText={(t) => set('description', t)} multiline numberOfLines={4}
          maxLength={600} help="2 sampai 3 kalimat: bentuk, cara pakai, ukuran." />
      </View>

      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Varian, harga, dan stok</AppText>
        {f.variants.map((v, i) => (
          <View key={v.key} style={styles.variant} role="group" aria-label={`Varian ${i + 1}`}>
            <View style={styles.vHead}>
              <AppText variant="link">Varian {i + 1}</AppText>
              {f.variants.length > 1 ? (
                <IconButton label={`Hapus varian ${v.label || i + 1}`} size={36} tone="outline"
                  onPress={() => set('variants', f.variants.filter((x) => x.key !== v.key))}>
                  <TrashIcon size={16} color={colors.ink} />
                </IconButton>
              ) : null}
            </View>
            <TextField label="Nama varian" value={v.label} onChangeText={(t) => setVariant(v.key, { label: t })} maxLength={40}
              placeholder="Contoh: Biru Putih" error={errors[`${v.key}.label`]} />
            <TextField label="Harga (Rp)" value={v.price} onChangeText={(t) => setVariant(v.key, { price: digits(t) })}
              inputMode="numeric" keyboardType="number-pad" maxLength={8} error={errors[`${v.key}.price`]}
              help={Number(v.price) > 0 ? `Tampil sebagai ${formatRupiah(Number(v.price))}` : 'Angka saja, tanpa titik.'} />
            {v.id ? (
              <AppText variant="meta" tone="mute">
                Stok sekarang {v.current}{v.reserved ? `, ${v.reserved} sedang dipesan` : ''}. Ubah stok dari daftar produk agar tercatat di riwayat.
              </AppText>
            ) : (
              <TextField label="Stok awal" value={v.stock} onChangeText={(t) => setVariant(v.key, { stock: digits(t) })}
                inputMode="numeric" keyboardType="number-pad" maxLength={4} help="Tercatat di riwayat stok sebagai produksi baru." />
            )}
          </View>
        ))}
        {errors.variants ? <AppText variant="meta" tone="danger" role="alert">{errors.variants}</AppText> : null}
        <Button label="Tambah varian" kind="secondary" compact icon={<PlusIcon size={16} color={colors.ink} />}
          onPress={() => set('variants', [...f.variants, newVariant()])} style={{ alignSelf: 'flex-start' }} />
      </View>

      <View style={styles.section}>
        <TextField label="Batas stok rendah" value={f.threshold} onChangeText={(t) => set('threshold', digits(t))}
          inputMode="numeric" keyboardType="number-pad" maxLength={3} error={errors.threshold}
          help="Produk ditandai Stok rendah bila stok salah satu varian sama dengan atau di bawah angka ini." />
        <SwitchRow label="Tampil di toko" hint={f.isActive ? 'Pelanggan bisa melihat dan membeli' : 'Tersembunyi dari pelanggan'}
          value={f.isActive} onChange={(v) => set('isActive', v)} />
      </View>

      {errors.form ? <AppText variant="body" tone="danger" role="alert">{errors.form}</AppText> : null}
      <Button label={isNew ? 'Simpan produk' : 'Simpan perubahan'} onPress={submit} loading={save.isPending} full />

      {!isNew && existing ? (
        <View style={styles.danger}>
          {!confirmDelete ? (
            <Button label="Hapus produk" kind="secondary" full icon={<TrashIcon size={16} color={colors.ink} />}
              onPress={() => setConfirmDelete(true)} />
          ) : (
            <View style={{ gap: space.md }} role="alert">
              <AppText variant="body">
                Hapus {existing.name} beserta varian dan riwayat stoknya? Pesanan lama tetap menyimpan nama dan harganya. Tindakan ini tidak bisa dibatalkan.
              </AppText>
              <View style={styles.row}>
                <Button label="Batal" kind="secondary" compact onPress={() => setConfirmDelete(false)} />
                <Button label="Ya, hapus" kind="secondary" compact loading={del.isPending}
                  onPress={() => del.mutate({ id: existing.id, images: existing.images }, {
                    onSuccess: () => router.replace('/kelola/produk'),
                    onError: (err) => { setConfirmDelete(false); setErrors({ form: ownerError(err, 'Produk gagal dihapus. Coba lagi.') }); },
                  })} />
              </View>
            </View>
          )}
        </View>
      ) : null}
    </Screen>
  );
}

function ProductForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'baru';
  const products = useOwnerProducts();
  const categories = useCategories();
  const existing = products.data?.find((p) => p.id === id);
  const title = isNew ? 'Tambah produk' : 'Ubah produk';

  const err = products.isError ? products.error : categories.isError ? categories.error : null;
  if (!categories.data || (!isNew && !products.data)) {
    return (
      <Screen label={title}>
        <PageHeader title={title} fallback="/kelola/produk" />
        {err ? <QueryError title="Data produk belum termuat" error={err} onRetry={() => { products.refetch(); categories.refetch(); }} />
          : <View style={styles.skeleton} aria-busy aria-label="Memuat produk" />}
      </Screen>
    );
  }
  if (!isNew && !existing) {
    return (
      <Screen label={title}>
        <PageHeader title={title} fallback="/kelola/produk" />
        <StateView kind="empty" title="Produk tidak ditemukan" message="Produk ini mungkin sudah dihapus oleh akun pemilik lain."
          actionLabel="Kembali ke daftar produk" onAction={() => router.replace('/kelola/produk')} />
      </Screen>
    );
  }

  const initial: Draft = existing
    ? fromProduct(existing)
    : { name: '', categoryId: categories.data[0]?.id ?? '', material: '', description: '', isActive: true, threshold: '3', images: [], variants: [newVariant()] };

  return <ProductFormBody key={id} id={id} isNew={isNew} initial={initial} existing={existing} cats={categories.data} />;
}

export default function ProductFormScreen() {
  return <RequireOwner><ProductForm /></RequireOwner>;
}

const styles = StyleSheet.create({
  skeleton: { height: 320, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  section: { gap: space.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  variant: { gap: space.md, backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg },
  vHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 },
  note: { backgroundColor: colors.sand, borderRadius: radius.control, padding: space.lg },
  danger: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.xl },
  row: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
});
