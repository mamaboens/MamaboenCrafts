import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, XIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { StateView } from '@/components/StateView';
import { TextField } from '@/components/TextField';
import { productImage, storeImage } from '@/data/images';
import type { Showcase } from '@/data/types';
import { QueryError } from '@/features/catalog/QueryError';
import {
  ownerError, removeUploads, useDeleteShowcase, useOwnerProducts, useSaveShowcase, type OwnerProduct,
} from '@/features/owner/api';
import { PhotoGrid } from '@/features/owner/PhotoGrid';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { useShowcases } from '@/features/showcase/api';
import { currentMonth, isMonth, monthLabel } from '@/lib/month';
import { colors, radius, space } from '@/theme/tokens';

type Kind = 'featured' | 'new';
const kindName: Record<Kind, string> = { featured: 'Produk unggulan', new: 'Produk baru' };

function Thumb({ p }: { p: OwnerProduct }) {
  const src = productImage(p.images[0], 'card');
  return <View style={styles.thumb}>{src ? <Image source={src} style={styles.img} contentFit="cover" accessibilityLabel="" /> : null}</View>;
}

function Section({ kind, ids, products, onChange }: {
  kind: Kind; ids: string[]; products: OwnerProduct[]; onChange: (ids: string[]) => void;
}) {
  const [picking, setPicking] = useState(false);
  const [term, setTerm] = useState('');
  const byId = new Map(products.map((p) => [p.id, p]));
  const chosen = ids.map((id) => byId.get(id)).filter((p): p is OwnerProduct => !!p);
  const t = term.trim().toLowerCase();
  const candidates = products.filter((p) => p.isActive && !ids.includes(p.id) && (!t || p.name.toLowerCase().includes(t)));
  const name = kindName[kind];

  const move = (i: number, j: number) => {
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <View style={styles.section} role="group" aria-label={name}>
      <View style={{ gap: 2 }}>
        <AppText variant="section" role="heading" aria-level={2}>{name}</AppText>
        <AppText variant="meta" tone="mute">
          {kind === 'featured'
            ? 'Tampil paling atas di beranda. Empat pertama terlihat di beranda, sisanya di halaman showcase.'
            : 'Diberi pita "Baru" di katalog selama bulan ini.'}
        </AppText>
      </View>

      {chosen.length === 0 ? (
        <AppText variant="body" tone="mute">Belum ada produk dipilih.</AppText>
      ) : (
        <View style={styles.list}>
          {chosen.map((p, i) => (
            <View key={p.id} style={styles.item}>
              <AppText variant="meta" tone="mute" style={styles.num}>{i + 1}</AppText>
              <Thumb p={p} />
              <AppText variant="body" style={{ flex: 1 }} numberOfLines={2}>{p.name}</AppText>
              <View style={styles.actions}>
                <View style={i === 0 && styles.dim}>
                  <IconButton label={`Naikkan ${p.name}`} size={36} tone="outline" onPress={() => i > 0 && move(i, i - 1)}>
                    <ArrowUpIcon size={14} color={colors.ink} />
                  </IconButton>
                </View>
                <View style={i === chosen.length - 1 && styles.dim}>
                  <IconButton label={`Turunkan ${p.name}`} size={36} tone="outline" onPress={() => i < chosen.length - 1 && move(i, i + 1)}>
                    <ArrowDownIcon size={14} color={colors.ink} />
                  </IconButton>
                </View>
                <IconButton label={`Keluarkan ${p.name} dari ${name.toLowerCase()}`} size={36} tone="outline"
                  onPress={() => onChange(ids.filter((x) => x !== p.id))}>
                  <XIcon size={14} color={colors.ink} />
                </IconButton>
              </View>
            </View>
          ))}
        </View>
      )}

      {picking ? (
        <View style={styles.picker}>
          <SearchField value={term} onChange={setTerm} placeholder="Cari produk aktif" label={`Cari produk untuk ${name.toLowerCase()}`} />
          {candidates.length === 0 ? (
            <AppText variant="meta" tone="mute">
              {t ? 'Tidak ada produk aktif yang cocok.' : 'Semua produk aktif sudah dipilih. Produk nonaktif tidak bisa dipajang.'}
            </AppText>
          ) : candidates.map((p) => (
            <View key={p.id} style={styles.item}>
              <Thumb p={p} />
              <AppText variant="body" style={{ flex: 1 }} numberOfLines={2}>{p.name}</AppText>
              <Button label="Pilih" kind="secondary" compact accessibilityHint={`Tambahkan ${p.name} ke ${name.toLowerCase()}`}
                onPress={() => onChange([...ids, p.id])} />
            </View>
          ))}
          <Button label="Selesai memilih" kind="secondary" compact onPress={() => { setPicking(false); setTerm(''); }}
            style={{ alignSelf: 'flex-end' }} />
        </View>
      ) : (
        <Button label={`Tambah ${name.toLowerCase()}`} kind="secondary" compact icon={<PlusIcon size={16} color={colors.ink} />}
          onPress={() => setPicking(true)} style={{ alignSelf: 'flex-start' }} />
      )}
    </View>
  );
}

function ShowcaseFormBody({ month, existing, productList }: {
  month: string; existing?: Showcase; productList: OwnerProduct[];
}) {
  const save = useSaveShowcase();
  const del = useDeleteShowcase();
  const [theme, setTheme] = useState(existing?.theme ?? '');
  const [desc, setDesc] = useState(existing?.description ?? '');
  const [banner, setBanner] = useState<string[]>(existing?.bannerPath ? [existing.bannerPath] : []);
  const [featured, setFeatured] = useState<string[]>(existing?.featured ?? []);
  const [fresh, setFresh] = useState<string[]>(existing?.fresh ?? []);
  const [error, setError] = useState('');
  const [themeError, setThemeError] = useState('');
  const [confirm, setConfirm] = useState(false);

  const title = `Showcase ${monthLabel(month)}`;

  const submit = () => {
    if (theme.trim().length < 3) { setThemeError('Isi tema bulan ini, misalnya "Kado akhir tahun".'); return; }
    if (featured.length + fresh.length === 0) { setError('Pilih minimal satu produk unggulan atau produk baru.'); return; }
    save.mutate(
      {
        month, theme: theme.trim(), description: desc.trim(), banner_path: banner[0] ?? null,
        items: [...featured.map((id) => ({ product_id: id, kind: 'featured' as const })), ...fresh.map((id) => ({ product_id: id, kind: 'new' as const }))],
      },
      {
        onSuccess: () => {
          if (existing?.bannerPath && existing.bannerPath !== banner[0]) removeUploads('store-media', [existing.bannerPath]);
          router.replace('/kelola/showcase');
        },
        onError: (e) => setError(ownerError(e, 'Showcase gagal disimpan. Periksa koneksi, lalu coba lagi.')),
      },
    );
  };

  return (
    <Screen label={title}>
      <PageHeader title={title} fallback="/kelola/showcase" />
      <AppText variant="body" tone="mute">
        {month === currentMonth() ? 'Tampil di beranda pelanggan begitu disimpan.'
          : month > currentMonth() ? `Tampil ke pelanggan mulai 1 ${monthLabel(month)}.`
            : 'Showcase bulan lalu. Pelanggan melihatnya di arsip.'}
      </AppText>

      <View style={styles.section}>
        <TextField label="Tema bulan ini" value={theme} onChangeText={(t) => { setTheme(t); setThemeError(''); }} maxLength={60}
          error={themeError} placeholder="Contoh: Kado akhir tahun" help="Judul banner di beranda." />
        <TextField label="Deskripsi singkat" value={desc} onChangeText={setDesc} maxLength={160} multiline numberOfLines={2}
          help="Satu kalimat di bawah judul banner." />
        <PhotoGrid label="Foto banner" paths={banner} onChange={setBanner} max={1} bucket="store-media" folder="showcase"
          resolve={storeImage} itemName={theme || 'showcase'} help="Kosongkan untuk memakai foto produk unggulan pertama." />
      </View>

      <Section kind="featured" ids={featured} products={productList} onChange={(v) => { setFeatured(v); setError(''); }} />
      <Section kind="new" ids={fresh} products={productList} onChange={(v) => { setFresh(v); setError(''); }} />

      {error ? <AppText variant="body" tone="danger" role="alert">{error}</AppText> : null}
      <Button label="Simpan showcase" onPress={submit} loading={save.isPending} full />

      {existing ? (
        <View style={styles.dangerZone}>
          {confirm ? (
            <View style={{ gap: space.sm }} role="alert">
              <AppText variant="body">
                Hapus showcase {monthLabel(month)}? {month === currentMonth() ? 'Beranda kembali menampilkan produk terbaru. ' : ''}Tindakan ini tidak bisa dibatalkan.
              </AppText>
              <View style={styles.row}>
                <Button label="Batal" kind="secondary" compact onPress={() => setConfirm(false)} />
                <Button label="Ya, hapus" kind="secondary" compact loading={del.isPending}
                  onPress={() => del.mutate(existing.id, {
                    onSuccess: () => { if (existing.bannerPath) removeUploads('store-media', [existing.bannerPath]); router.replace('/kelola/showcase'); },
                    onError: (e) => { setConfirm(false); setError(ownerError(e, 'Showcase gagal dihapus. Coba lagi.')); },
                  })} />
              </View>
            </View>
          ) : (
            <Button label="Hapus showcase" kind="secondary" full onPress={() => setConfirm(true)} />
          )}
        </View>
      ) : null}
    </Screen>
  );
}

function Editor() {
  const { month } = useLocalSearchParams<{ month: string }>();
  const showcases = useShowcases();
  const products = useOwnerProducts();
  const title = `Showcase ${isMonth(month) ? monthLabel(month) : ''}`.trim();

  if (!isMonth(month)) {
    return (
      <Screen label="Showcase">
        <PageHeader title="Showcase" fallback="/kelola/showcase" />
        <StateView kind="empty" title="Bulan tidak dikenal" message="Alamat halaman ini tidak berisi bulan yang benar."
          actionLabel="Kembali ke daftar showcase" onAction={() => router.replace('/kelola/showcase')} />
      </Screen>
    );
  }

  const err = showcases.isError ? showcases.error : products.isError ? products.error : null;
  if (!showcases.data || !products.data) {
    return (
      <Screen label={title}>
        <PageHeader title={title} fallback="/kelola/showcase" />
        {err ? <QueryError title="Data showcase belum termuat" error={err} onRetry={() => { showcases.refetch(); products.refetch(); }} />
          : <View style={styles.skeleton} aria-busy aria-label="Memuat showcase" />}
      </Screen>
    );
  }

  const existing = showcases.data.find((s) => s.month === month);
  return <ShowcaseFormBody key={month} month={month} existing={existing} productList={products.data} />;
}

export default function ShowcaseEditorScreen() {
  return <RequireOwner><Editor /></RequireOwner>;
}

const styles = StyleSheet.create({
  skeleton: { height: 320, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  section: { gap: space.md },
  list: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.sm, gap: space.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56, paddingHorizontal: space.xs },
  num: { width: 16, textAlign: 'center' },
  thumb: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.sand, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  actions: { flexDirection: 'row', gap: space.xs },
  dim: { opacity: 0.35 },
  picker: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.md, gap: space.sm },
  dangerZone: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.xl },
  row: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
});
