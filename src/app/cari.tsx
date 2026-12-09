import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { SwitchRow } from '@/components/SwitchRow';
import { TextField } from '@/components/TextField';
import { useProducts } from '@/features/catalog/api';
import { ProductGrid, ProductGridSkeleton } from '@/features/catalog/ProductGrid';
import { QueryError } from '@/features/catalog/QueryError';
import { space } from '@/theme/tokens';

const ranges = [
  { key: 'semua', label: 'Semua harga', test: () => true },
  { key: 'bawah30', label: 'Di bawah Rp 30.000', test: (p: number) => p < 30000 },
  { key: '30-50', label: 'Rp 30.000 sampai Rp 50.000', test: (p: number) => p >= 30000 && p <= 50000 },
  { key: 'atas50', label: 'Di atas Rp 50.000', test: (p: number) => p > 50000 },
] as const;

/** Kata dicocokkan ke nama, bahan, kategori, dan warna; tanpa membedakan huruf besar. */
function matches(text: string, q: string) {
  return q.split(/\s+/).filter(Boolean).every((w) => text.includes(w));
}

export default function SearchScreen() {
  const products = useProducts();
  const [q, setQ] = useState('');
  const [range, setRange] = useState<(typeof ranges)[number]['key']>('semua');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const result = useMemo(() => {
    const query = q.trim().toLowerCase();
    const test = ranges.find((r) => r.key === range)!.test;
    return (products.data ?? []).filter((p) => {
      const hay = [p.name, p.material, p.categoryName ?? '', ...p.variants.map((v) => v.label)].join(' ').toLowerCase();
      const variants = p.variants.filter((v) => test(v.price) && (!onlyAvailable || v.stock > 0));
      return variants.length > 0 && (!query || matches(hay, query));
    });
  }, [products.data, q, range, onlyAvailable]);

  const filtered = q.trim() !== '' || range !== 'semua' || onlyAvailable;
  const reset = () => { setQ(''); setRange('semua'); setOnlyAvailable(false); };

  return (
    <Screen label="Cari produk">
      <PageHeader title="Cari produk" />
      <TextField label="Kata pencarian" value={q} onChangeText={setQ} placeholder="Contoh: gelang merah, mutiara"
        autoCapitalize="none" autoCorrect={false} returnKeyType="search" inputMode="search" />

      <View style={{ gap: space.sm }}>
        <AppText variant="link" nativeID="label-harga">Harga</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} role="radiogroup" aria-labelledby="label-harga"
          style={styles.bleed} contentContainerStyle={styles.chips}>
          {ranges.map((r) => (
            <Chip key={r.key} kind="option" label={r.label} selected={range === r.key} onPress={() => setRange(r.key)} />
          ))}
        </ScrollView>
      </View>
      <SwitchRow label="Hanya yang masih ada stok" value={onlyAvailable} onChange={setOnlyAvailable} />

      {products.isPending ? (
        <ProductGridSkeleton />
      ) : products.isError && !products.data ? (
        <QueryError error={products.error} onRetry={() => products.refetch()} />
      ) : result.length === 0 ? (
        <StateView kind="empty" title="Tidak ada produk yang cocok"
          message={q.trim() ? `Belum ada produk untuk "${q.trim()}" dengan filter ini. Coba kata lain atau hapus filter.` : 'Coba ubah rentang harga atau matikan filter stok.'}
          actionLabel="Hapus semua filter" onAction={reset} />
      ) : (
        <View style={{ gap: space.md }}>
          <View style={styles.countRow}>
            <AppText variant="meta" tone="mute" aria-live="polite">{result.length} produk</AppText>
            {filtered ? <Button label="Hapus filter" kind="secondary" compact onPress={reset} /> : null}
          </View>
          <ProductGrid products={result} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.screen },
  chips: { gap: space.sm, paddingHorizontal: space.screen },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
