import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { CaretRightIcon, ReceiptIcon } from '@/components/icons';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { StateView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import type { Order } from '@/data/types';
import { QueryError } from '@/features/catalog/QueryError';
import { TabNav } from '@/features/nav/TabNav';
import { useOwnerOrders } from '@/features/orders/api';
import { OrderStatusBadge } from '@/features/orders/OrderSections';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

type Filter = 'semua' | 'cek' | 'proses' | 'dikirim' | 'selesai';

const needsProcess = (o: Order) => o.status === 'dibayar' || o.status === 'diproses';
const isClosed = (o: Order) => o.status === 'selesai' || o.status === 'dibatalkan';

function OwnerOrdersPanel() {
  const q = useOwnerOrders();
  const [filter, setFilter] = useState<Filter>('semua');
  const [search, setSearch] = useState('');

  const all = useMemo(() => q.data ?? [], [q.data]);
  const counts = useMemo(() => ({
    semua: all.length,
    cek: all.filter((o) => o.status === 'menunggu_konfirmasi').length,
    proses: all.filter(needsProcess).length,
    dikirim: all.filter((o) => o.status === 'dikirim').length,
    selesai: all.filter(isClosed).length,
  }), [all]);

  const term = search.trim().toLowerCase();
  const list = all
    .filter((o) => {
      if (filter === 'cek') return o.status === 'menunggu_konfirmasi';
      if (filter === 'proses') return needsProcess(o);
      if (filter === 'dikirim') return o.status === 'dikirim';
      if (filter === 'selesai') return isClosed(o);
      return true;
    })
    .filter((o) => !term
      || o.orderNumber.toLowerCase().includes(term)
      || o.shipRecipient.toLowerCase().includes(term)
      || (o.customerName ?? '').toLowerCase().includes(term));

  return (
    <Screen label="Kelola pesanan" footer={<TabNav />} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }}>
      <AppText variant="greeting" role="heading" aria-level={1}>Pesanan</AppText>

      <View style={{ gap: space.md }}>
        <SearchField value={search} onChange={setSearch} placeholder="Cari nomor pesanan atau nama pembeli" label="Cari pesanan" />
        <View role="tablist" aria-label="Saring pesanan" style={styles.filters}>
          <Chip label={`Semua (${counts.semua})`} selected={filter === 'semua'} onPress={() => setFilter('semua')} />
          <Chip label={`Cek bayar (${counts.cek})`} selected={filter === 'cek'} onPress={() => setFilter('cek')} />
          <Chip label={`Perlu kirim (${counts.proses})`} selected={filter === 'proses'} onPress={() => setFilter('proses')} />
          <Chip label={`Dikirim (${counts.dikirim})`} selected={filter === 'dikirim'} onPress={() => setFilter('dikirim')} />
          <Chip label={`Selesai (${counts.selesai})`} selected={filter === 'selesai'} onPress={() => setFilter('selesai')} />
        </View>
      </View>

      {q.isPending && !q.data ? (
        <View style={{ gap: space.md }} aria-busy aria-label="Memuat pesanan">
          {[0, 1, 2].map((i) => <View key={i} style={styles.skeleton} />)}
        </View>
      ) : q.isError && !q.data ? (
        <QueryError title="Pesanan belum termuat" error={q.error} onRetry={() => { q.refetch(); }} />
      ) : all.length === 0 ? (
        <StateView kind="empty" icon={<ReceiptIcon size={28} color={colors.goldDeep} />} title="Belum ada pesanan masuk"
          message="Pesanan dari pelanggan akan muncul di sini untuk diperiksa pembayarannya dan dikirim." />
      ) : list.length === 0 ? (
        <StateView kind="empty" title="Tidak ada pesanan yang cocok"
          message="Coba ubah saringan atau kata pencarian untuk melihat pesanan lain."
          actionLabel="Tampilkan semua" onAction={() => { setFilter('semua'); setSearch(''); }} />
      ) : (
        <View style={{ gap: space.md }}>
          {list.map((o) => {
            const first = o.items[0];
            const extra = o.items.length > 1 ? ` +${o.items.length - 1} barang lain` : '';
            const buyer = o.customerName || o.shipRecipient;
            return (
              <Touchable key={o.id} role="link"
                aria-label={`Pesanan ${o.orderNumber}, ${buyer}, ${formatRupiah(o.total)}`}
                onPress={() => router.push({ pathname: '/kelola/pesanan/[id]', params: { id: o.id } } as Href)}
                style={({ hovered }) => [styles.card, hovered && styles.hover]}>
                <View style={styles.head}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="cardName">{o.orderNumber}</AppText>
                    <AppText variant="meta" tone="mute">{buyer} · {formatDateTime(o.createdAt)}</AppText>
                  </View>
                  <CaretRightIcon size={18} color={colors.mute} aria-hidden />
                </View>
                <OrderStatusBadge status={o.status} viewer="owner" />
                {first ? (
                  <AppText variant="body" tone="mute" numberOfLines={1}>
                    {first.productName} ({first.variantLabel}) x{first.quantity}{extra}
                  </AppText>
                ) : null}
                <View style={styles.foot}>
                  <AppText variant="meta" tone="mute">{o.courier} {o.courierService}</AppText>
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

export default function OwnerOrdersScreen() {
  return <RequireOwner><OwnerOrdersPanel /></RequireOwner>;
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  skeleton: { height: 140, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  hover: { backgroundColor: '#FFFDF8' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: space.xs, borderTopWidth: 1, borderTopColor: colors.line },
});
