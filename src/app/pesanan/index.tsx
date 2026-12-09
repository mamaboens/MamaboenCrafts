import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { CaretRightIcon, ReceiptIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import type { Order } from '@/data/types';
import { RequireAuth } from '@/features/account/RequireAuth';
import { QueryError } from '@/features/catalog/QueryError';
import { useMyOrders } from '@/features/orders/api';
import { OrderStatusBadge } from '@/features/orders/OrderSections';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

type Filter = 'semua' | 'bayar' | 'berjalan' | 'selesai';

const isRunning = (o: Order) => ['menunggu_konfirmasi', 'dibayar', 'diproses', 'dikirim'].includes(o.status);
const isDone = (o: Order) => ['selesai', 'dibatalkan'].includes(o.status);

function OrdersList() {
  const q = useMyOrders();
  const [filter, setFilter] = useState<Filter>('semua');
  const all = useMemo(() => q.data ?? [], [q.data]);

  const counts = useMemo(() => ({
    semua: all.length,
    bayar: all.filter((o) => o.status === 'menunggu_pembayaran').length,
    berjalan: all.filter(isRunning).length,
    selesai: all.filter(isDone).length,
  }), [all]);

  const list = all.filter((o) => {
    if (filter === 'bayar') return o.status === 'menunggu_pembayaran';
    if (filter === 'berjalan') return isRunning(o);
    if (filter === 'selesai') return isDone(o);
    return true;
  });

  return (
    <Screen label="Pesanan saya" refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }}>
      <PageHeader title="Pesanan saya" fallback="/akun" />

      {all.length > 0 ? (
        <View role="tablist" aria-label="Saring pesanan" style={styles.filters}>
          <Chip label={`Semua (${counts.semua})`} selected={filter === 'semua'} onPress={() => setFilter('semua')} />
          <Chip label={`Perlu dibayar (${counts.bayar})`} selected={filter === 'bayar'} onPress={() => setFilter('bayar')} />
          <Chip label={`Berjalan (${counts.berjalan})`} selected={filter === 'berjalan'} onPress={() => setFilter('berjalan')} />
          <Chip label={`Selesai (${counts.selesai})`} selected={filter === 'selesai'} onPress={() => setFilter('selesai')} />
        </View>
      ) : null}

      {q.isPending && !q.data ? (
        <View style={{ gap: space.md }} aria-busy aria-label="Memuat pesanan">
          {[0, 1, 2].map((i) => <View key={i} style={styles.skeleton} />)}
        </View>
      ) : q.isError && !q.data ? (
        <QueryError title="Pesanan belum termuat" error={q.error} onRetry={() => { q.refetch(); }} />
      ) : all.length === 0 ? (
        <StateView kind="empty" icon={<ReceiptIcon size={28} color={colors.goldDeep} />} title="Belum ada pesanan"
          message="Pesanan yang kamu buat akan tampil di sini beserta status pengiriman dan nomor resinya."
          actionLabel="Mulai belanja" onAction={() => router.replace('/kategori')} />
      ) : list.length === 0 ? (
        <StateView kind="empty" title="Tidak ada pesanan di saringan ini"
          message="Pilih saringan lain untuk melihat pesananmu."
          actionLabel="Tampilkan semua" onAction={() => setFilter('semua')} />
      ) : (
        <View style={{ gap: space.md }}>
          {list.map((o) => {
            const first = o.items[0];
            const extra = o.items.length > 1 ? ` +${o.items.length - 1} barang lain` : '';
            return (
              <Touchable key={o.id} role="link"
                aria-label={`Pesanan ${o.orderNumber}, ${formatRupiah(o.total)}`}
                onPress={() => router.push({ pathname: '/pesanan/[id]', params: { id: o.id } } as Href)}
                style={({ hovered }) => [styles.card, hovered && styles.hover]}>
                <View style={styles.head}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="cardName">{o.orderNumber}</AppText>
                    <AppText variant="meta" tone="mute">{formatDateTime(o.createdAt)}</AppText>
                  </View>
                  <CaretRightIcon size={18} color={colors.mute} aria-hidden />
                </View>
                <OrderStatusBadge status={o.status} viewer="customer" />
                {first ? (
                  <AppText variant="body" tone="mute" numberOfLines={1}>
                    {first.productName} ({first.variantLabel}) x{first.quantity}{extra}
                  </AppText>
                ) : null}
                <View style={styles.foot}>
                  <AppText variant="meta" tone="mute">Total</AppText>
                  <AppText variant="price" tone="goldDeep">{formatRupiah(o.total)}</AppText>
                </View>
              </Touchable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

export default function CustomerOrdersScreen() {
  return <RequireAuth><OrdersList /></RequireAuth>;
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  skeleton: { height: 140, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  hover: { backgroundColor: '#FFFDF8' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: space.xs, borderTopWidth: 1, borderTopColor: colors.line },
});
