import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { QueryError } from '@/features/catalog/QueryError';
import { useOwnerProducts, useStockHistory, type StockMove } from '@/features/owner/api';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { colors, radius, space } from '@/theme/tokens';

const reasonLabel: Record<StockMove['reason'], string> = {
  produksi: 'Produksi baru',
  koreksi: 'Koreksi hitung',
  rusak: 'Rusak atau hilang',
  pesanan: 'Terjual (pesanan dibayar)',
  pembatalan: 'Pesanan dibatalkan',
};

const when = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

function History() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const products = useOwnerProducts();
  const product = products.data?.find((p) => p.id === id);
  const q = useStockHistory(id);

  return (
    <Screen label="Riwayat stok">
      <PageHeader title="Riwayat stok" fallback="/kelola/produk" />
      {product ? (
        <View style={{ gap: 2 }}>
          <AppText variant="cardName">{product.name}</AppText>
          <AppText variant="meta" tone="mute">
            {product.variants.map((v) => `${v.label} ${v.stock}`).join(' · ')}
          </AppText>
        </View>
      ) : null}

      {q.isPending ? (
        <View style={styles.skeleton} aria-busy aria-label="Memuat riwayat stok" />
      ) : q.isError ? (
        <QueryError title="Riwayat stok belum termuat" error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.length === 0 ? (
        <StateView kind="empty" title="Belum ada perubahan stok"
          message="Stok produk ini belum pernah diubah lewat aplikasi. Perubahan dari tombol Ubah stok dan dari pesanan akan tercatat di sini."
          actionLabel="Kembali ke daftar produk" onAction={() => router.replace('/kelola/produk')} />
      ) : (
        <View style={styles.list} role="list">
          {q.data.map((m) => (
            <View key={m.id} style={styles.row} role="listitem">
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="body">{m.variantLabel} · {reasonLabel[m.reason]}</AppText>
                {m.note ? <AppText variant="meta" tone="mute">{m.note}</AppText> : null}
                <AppText variant="meta" tone="mute">
                  {when.format(new Date(m.createdAt))}{m.actorName ? `, oleh ${m.actorName}` : ''}
                </AppText>
              </View>
              <AppText variant="price" aria-label={`${m.delta > 0 ? 'bertambah' : 'berkurang'} ${Math.abs(m.delta)}`}
                style={m.delta < 0 && { color: colors.mute }}>
                {m.delta > 0 ? `+${m.delta}` : `−${Math.abs(m.delta)}`}
              </AppText>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

export default function StockHistoryScreen() {
  return <RequireOwner><History /></RequireOwner>;
}

const styles = StyleSheet.create({
  skeleton: { height: 200, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  list: { backgroundColor: colors.paper, borderRadius: radius.card, paddingHorizontal: space.lg },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md,
    borderBottomWidth: 1, borderBottomColor: colors.line,
  },
});
