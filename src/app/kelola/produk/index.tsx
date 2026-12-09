import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ClockCounterClockwiseIcon, EyeSlashIcon, PencilSimpleIcon, PlusIcon, WarningIcon } from '@/components/icons';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { StateView } from '@/components/StateView';
import { StatusPill } from '@/components/StatusPill';
import { Touchable } from '@/components/Touchable';
import { productImage } from '@/data/images';
import { QueryError } from '@/features/catalog/QueryError';
import { TabNav } from '@/features/nav/TabNav';
import { available, isLowStock, useOwnerProducts, type OwnerProduct } from '@/features/owner/api';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { StockEditor } from '@/features/owner/StockEditor';
import { formatRupiah } from '@/lib/format';
import { colors, radius, space, touch } from '@/theme/tokens';

type Filter = 'semua' | 'rendah' | 'nonaktif';

function SmallLink({ label, a11y, icon, onPress }: { label: string; a11y: string; icon: React.ReactNode; onPress: () => void }) {
  return (
    <Touchable role="link" aria-label={a11y} onPress={onPress} style={styles.smallLink}>
      <View aria-hidden>{icon}</View>
      <AppText variant="link" tone="goldDeep">{label}</AppText>
    </Touchable>
  );
}

function ProductRow({ p, editing, onEdit, onDone }: {
  p: OwnerProduct; editing: string | null; onEdit: (id: string | null) => void; onDone: (m: string) => void;
}) {
  const low = isLowStock(p);
  const thumb = productImage(p.images[0], 'card');
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.thumb}>
          {thumb ? <Image source={thumb} style={styles.thumbImg} contentFit="cover" accessibilityLabel="" /> : null}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="cardName" role="heading" aria-level={2}>{p.name}</AppText>
          <AppText variant="meta" tone="mute">{p.categoryName}</AppText>
          <View style={styles.pills}>
            {!p.isActive ? <StatusPill label="Nonaktif, tidak tampil di toko" icon={<EyeSlashIcon size={12} color={colors.ink} />} /> : null}
            {low ? <StatusPill action label="Stok rendah" icon={<WarningIcon size={12} color={colors.night} />} /> : null}
          </View>
        </View>
      </View>

      <View style={styles.variants}>
        {p.variants.map((v) => {
          const free = available(v);
          const vLow = p.isActive && free <= p.lowStockThreshold;
          return (
            <View key={v.id} style={styles.variant}>
              <View style={styles.vRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="body">{v.label}</AppText>
                  <AppText variant="meta" tone="mute">{formatRupiah(v.price)}</AppText>
                </View>
                <View style={styles.stockCol}>
                  <AppText variant="price" style={vLow && styles.lowNum}>{v.stock}</AppText>
                  <AppText variant="meta" tone="mute">
                    {v.reserved ? `${v.reserved} dipesan, ${free} bisa dijual` : vLow ? `stok rendah (batas ${p.lowStockThreshold})` : 'stok'}
                  </AppText>
                </View>
                {editing !== v.id ? (
                  <Button label="Ubah stok" kind="secondary" compact onPress={() => onEdit(v.id)}
                    accessibilityHint={`${p.name} ${v.label}, stok ${v.stock}`} />
                ) : null}
              </View>
              {editing === v.id ? (
                <StockEditor variant={v} productName={p.name} onCancel={() => onEdit(null)}
                  onDone={(m) => { onEdit(null); onDone(m); }} />
              ) : null}
            </View>
          );
        })}
      </View>

      <View style={styles.links}>
        <SmallLink label="Ubah produk" a11y={`Ubah produk ${p.name}`} icon={<PencilSimpleIcon size={16} color={colors.goldDeep} />}
          onPress={() => router.push({ pathname: '/kelola/produk/[id]', params: { id: p.id } })} />
        <SmallLink label="Riwayat stok" a11y={`Riwayat stok ${p.name}`} icon={<ClockCounterClockwiseIcon size={16} color={colors.goldDeep} />}
          onPress={() => router.push({ pathname: '/kelola/produk/[id]/riwayat', params: { id: p.id } })} />
      </View>
    </View>
  );
}

function ProductsPanel() {
  const q = useOwnerProducts();
  const [filter, setFilter] = useState<Filter>('semua');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const all = useMemo(() => q.data ?? [], [q.data]);
  const counts = useMemo(() => ({
    semua: all.length,
    rendah: all.filter(isLowStock).length,
    nonaktif: all.filter((p) => !p.isActive).length,
  }), [all]);
  const term = search.trim().toLowerCase();
  const list = all
    .filter((p) => (filter === 'rendah' ? isLowStock(p) : filter === 'nonaktif' ? !p.isActive : true))
    .filter((p) => !term || p.name.toLowerCase().includes(term) || p.variants.some((v) => v.label.toLowerCase().includes(term)));

  return (
    <Screen label="Kelola produk" footer={<TabNav />} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <View style={styles.title}>
        <AppText variant="greeting" role="heading" aria-level={1}>Produk</AppText>
        <Button label="Tambah produk" kind="secondary" compact icon={<PlusIcon size={16} color={colors.ink} />}
          onPress={() => router.push({ pathname: '/kelola/produk/[id]', params: { id: 'baru' } })} />
      </View>

      <View style={{ gap: space.md }}>
        <SearchField value={search} onChange={setSearch} placeholder="Cari nama produk atau warna" label="Cari produk" />
        <View role="tablist" aria-label="Saring produk" style={styles.filters}>
          <Chip label={`Semua (${counts.semua})`} selected={filter === 'semua'} onPress={() => setFilter('semua')} />
          <Chip label={`Stok rendah (${counts.rendah})`} selected={filter === 'rendah'} onPress={() => setFilter('rendah')} />
          <Chip label={`Nonaktif (${counts.nonaktif})`} selected={filter === 'nonaktif'} onPress={() => setFilter('nonaktif')} />
        </View>
      </View>

      <AppText variant="meta" tone="success" aria-live="polite" style={!status && styles.hidden}>{status}</AppText>

      {q.isPending ? (
        <View style={{ gap: space.md }} aria-busy aria-label="Memuat produk">
          {[0, 1, 2].map((i) => <View key={i} style={[styles.card, styles.skeleton]} />)}
        </View>
      ) : q.isError && !q.data ? (
        <QueryError title="Produk belum termuat" error={q.error} onRetry={() => q.refetch()} />
      ) : all.length === 0 ? (
        <StateView kind="empty" title="Belum ada produk"
          message="Tambahkan produk pertama: foto, nama, harga, dan stok per varian."
          actionLabel="Tambah produk" onAction={() => router.push({ pathname: '/kelola/produk/[id]', params: { id: 'baru' } })} />
      ) : list.length === 0 ? (
        <StateView kind="empty"
          title={filter === 'rendah' && !term ? 'Semua stok aman' : 'Tidak ada yang cocok'}
          message={filter === 'rendah' && !term
            ? 'Tidak ada varian aktif yang stoknya di bawah batas. Batas diatur per produk di halaman Ubah produk.'
            : 'Coba kata lain, atau tampilkan semua produk.'}
          actionLabel="Tampilkan semua" onAction={() => { setFilter('semua'); setSearch(''); }} />
      ) : (
        <View style={{ gap: space.md }}>
          {list.map((p) => (
            <ProductRow key={p.id} p={p} editing={editing} onEdit={(id) => { setEditing(id); setStatus(''); }} onDone={setStatus} />
          ))}
        </View>
      )}
    </Screen>
  );
}

export default function OwnerProductsScreen() {
  return <RequireOwner><ProductsPanel /></RequireOwner>;
}

const styles = StyleSheet.create({
  title: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  hidden: { height: 0, overflow: 'hidden' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  skeleton: { height: 180, backgroundColor: '#F1EADB' },
  head: { flexDirection: 'row', gap: space.md },
  thumb: { width: 64, height: 64, borderRadius: radius.photo, backgroundColor: colors.sand, overflow: 'hidden' },
  thumbImg: { width: '100%', height: '100%' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  variants: { gap: space.sm },
  variant: { gap: space.sm, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.sm },
  vRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  stockCol: { alignItems: 'flex-end', minWidth: 64 },
  lowNum: { color: colors.goldDeep },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  smallLink: { minHeight: touch.min, flexDirection: 'row', alignItems: 'center', gap: space.xs, borderRadius: 8, paddingRight: space.xs },
});
