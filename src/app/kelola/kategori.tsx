import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { ArrowDownIcon, ArrowUpIcon, PackageIcon, PlusIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { productImage, storeImage } from '@/data/images';
import type { Category } from '@/data/types';
import { useCategories } from '@/features/catalog/api';
import { QueryError } from '@/features/catalog/QueryError';
import {
  ownerError, removeUploads, useDeleteCategory, useMoveCategory, useOwnerProducts, useSaveCategory,
} from '@/features/owner/api';
import { PhotoGrid } from '@/features/owner/PhotoGrid';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { colors, radius, space } from '@/theme/tokens';

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'kategori';

function Editor({ cat, all, onClose, onSaved }: {
  cat: Category | null; all: Category[]; onClose: () => void; onSaved: (m: string) => void;
}) {
  const save = useSaveCategory();
  const del = useDeleteCategory();
  const products = useOwnerProducts();
  const [name, setName] = useState(cat?.name ?? '');
  const [desc, setDesc] = useState(cat?.description ?? '');
  const [cover, setCover] = useState<string[]>(cat?.coverPath ? [cat.coverPath] : []);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const used = cat ? (products.data ?? []).filter((p) => p.categoryId === cat.id).length : 0;

  const submit = () => {
    const n = name.trim();
    if (n.length < 3) return setError('Isi nama kategori, minimal 3 huruf.');
    if (all.some((c) => c.id !== cat?.id && c.name.toLowerCase() === n.toLowerCase())) return setError('Nama kategori ini sudah ada.');
    let slug = slugify(n);
    for (let i = 2; all.some((c) => c.slug === slug); i++) slug = `${slugify(n)}-${i}`;
    save.mutate(
      cat
        ? { id: cat.id, name: n, description: desc.trim(), cover_path: cover[0] ?? null, sort_order: cat.sortOrder ?? 0 }
        : { slug, name: n, description: desc.trim(), cover_path: cover[0] ?? null, sort_order: Math.max(0, ...all.map((c) => c.sortOrder ?? 0)) + 1 },
      {
        onSuccess: () => {
          if (cat?.coverPath && cat.coverPath !== cover[0]) removeUploads('store-media', [cat.coverPath]);
          onSaved(`Kategori ${n} tersimpan.`);
        },
        onError: (e) => setError(ownerError(e, 'Kategori gagal disimpan. Periksa koneksi, lalu coba lagi.')),
      },
    );
  };

  return (
    <View style={styles.editor} role="group" aria-label={cat ? `Ubah kategori ${cat.name}` : 'Kategori baru'}>
      <TextField label="Nama kategori" value={name} onChangeText={(t) => { setName(t); setError(''); }} maxLength={40} />
      <TextField label="Keterangan singkat" value={desc} onChangeText={setDesc} maxLength={140} multiline numberOfLines={2}
        help="Tampil di bawah nama kategori, satu kalimat." />
      <PhotoGrid label="Foto sampul" paths={cover} onChange={setCover} max={1} bucket="store-media" folder="kategori"
        resolve={storeImage} itemName={name || 'kategori'} help="Kosongkan untuk memakai foto produk pertama di kategori ini." />
      {error ? <AppText variant="meta" tone="danger" role="alert">{error}</AppText> : null}
      <View style={styles.row}>
        <Button label="Batal" kind="secondary" compact onPress={onClose} />
        <Button label="Simpan kategori" compact loading={save.isPending} onPress={submit} />
      </View>
      {cat ? (
        used > 0 ? (
          <AppText variant="meta" tone="mute">
            Kategori ini dipakai {used} produk. Pindahkan produknya ke kategori lain dulu bila ingin menghapus.
          </AppText>
        ) : confirm ? (
          <View style={{ gap: space.sm }} role="alert">
            <AppText variant="body">Hapus kategori {cat.name}? Tindakan ini tidak bisa dibatalkan.</AppText>
            <View style={styles.row}>
              <Button label="Batal" kind="secondary" compact onPress={() => setConfirm(false)} />
              <Button label="Ya, hapus" kind="secondary" compact loading={del.isPending}
                onPress={() => del.mutate(cat.id!, {
                  onSuccess: () => { if (cat.coverPath) removeUploads('store-media', [cat.coverPath]); onSaved(`Kategori ${cat.name} dihapus.`); },
                  onError: (e) => { setConfirm(false); setError(ownerError(e, 'Kategori gagal dihapus. Coba lagi.')); },
                })} />
            </View>
          </View>
        ) : (
          <Button label="Hapus kategori" kind="secondary" compact onPress={() => setConfirm(true)} style={{ alignSelf: 'flex-start' }} />
        )
      ) : null}
    </View>
  );
}

function Categories() {
  const q = useCategories();
  const products = useOwnerProducts();
  const move = useMoveCategory();
  const [open, setOpen] = useState<string | null>(null);
  const [status, setStatusRaw] = useState({ text: '', ok: true });
  const setStatus = (text: string, ok = true) => setStatusRaw({ text, ok });
  const list = q.data ?? [];

  const swap = (i: number, j: number) => {
    const order = [...list];
    [order[i], order[j]] = [order[j], order[i]];
    // Nomori ulang 1..n agar urutan pasti benar walau data lama punya nomor kembar atau loncat.
    const rows = order.map((c, k) => ({ id: c.id!, sort_order: k + 1, old: c.sortOrder }))
      .filter((r) => r.sort_order !== r.old).map(({ id, sort_order }) => ({ id, sort_order }));
    move.mutate(rows, {
      onSuccess: () => setStatus(`${list[i].name} dipindah ke urutan ${j + 1}.`),
      onError: (e) => setStatus(ownerError(e, 'Urutan gagal disimpan. Coba lagi.'), false),
    });
  };

  return (
    <Screen label="Kelola kategori">
      <PageHeader title="Kategori" fallback="/akun" />
      <AppText variant="body" tone="mute">Urutan di sini sama dengan urutan chip kategori di beranda dan halaman Kategori.</AppText>
      <AppText variant="meta" tone={status.ok ? 'success' : 'danger'} aria-live="polite"
        style={!status.text && { height: 0, overflow: 'hidden' }}>{status.text}</AppText>

      {q.isPending ? (
        <View style={styles.skeleton} aria-busy aria-label="Memuat kategori" />
      ) : q.isError && !q.data ? (
        <QueryError title="Kategori belum termuat" error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <View style={{ gap: space.md }}>
          {list.map((c, i) => {
            const items = (products.data ?? []).filter((p) => p.categoryId === c.id);
            const cover = storeImage(c.coverPath) ?? productImage(items[0]?.images[0], 'card');
            return (
              <View key={c.id} style={styles.card}>
                <View style={styles.head}>
                  <View style={styles.cover}>
                    {cover ? <Image source={cover} style={styles.img} contentFit="cover" accessibilityLabel="" />
                      : <PackageIcon size={22} color={colors.goldDeep} aria-hidden />}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="cardName">{c.name}</AppText>
                    <AppText variant="meta" tone="mute">{products.data ? `${items.length} produk` : ' '}</AppText>
                  </View>
                  <View style={styles.order}>
                    <View style={i === 0 && styles.dim}>
                      <IconButton label={`Naikkan ${c.name}`} size={40} tone="outline" onPress={() => i > 0 && swap(i, i - 1)}>
                        <ArrowUpIcon size={16} color={colors.ink} />
                      </IconButton>
                    </View>
                    <View style={i === list.length - 1 && styles.dim}>
                      <IconButton label={`Turunkan ${c.name}`} size={40} tone="outline" onPress={() => i < list.length - 1 && swap(i, i + 1)}>
                        <ArrowDownIcon size={16} color={colors.ink} />
                      </IconButton>
                    </View>
                  </View>
                </View>
                {open === c.id ? (
                  <Editor cat={c} all={list} onClose={() => setOpen(null)} onSaved={(m) => { setOpen(null); setStatus(m); }} />
                ) : (
                  <Button label="Ubah" kind="secondary" compact onPress={() => { setOpen(c.id!); setStatus(''); }}
                    accessibilityHint={`Ubah kategori ${c.name}`} style={{ alignSelf: 'flex-start' }} />
                )}
              </View>
            );
          })}
          {open === 'baru' ? (
            <View style={styles.card}>
              <AppText variant="cardName" role="heading" aria-level={2}>Kategori baru</AppText>
              <Editor cat={null} all={list} onClose={() => setOpen(null)} onSaved={(m) => { setOpen(null); setStatus(m); }} />
            </View>
          ) : (
            <Button label="Tambah kategori" kind="secondary" icon={<PlusIcon size={16} color={colors.ink} />}
              onPress={() => { setOpen('baru'); setStatus(''); }} full />
          )}
        </View>
      )}
    </Screen>
  );
}

export default function OwnerCategoriesScreen() {
  return <RequireOwner><Categories /></RequireOwner>;
}

const styles = StyleSheet.create({
  skeleton: { height: 240, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cover: {
    width: 56, height: 56, borderRadius: radius.photo, backgroundColor: colors.sand, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  img: { width: '100%', height: '100%' },
  order: { flexDirection: 'row', gap: space.xs },
  dim: { opacity: 0.35 },
  editor: { gap: space.md },
  row: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
});
