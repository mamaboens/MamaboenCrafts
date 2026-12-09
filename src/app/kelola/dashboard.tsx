import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { CaretRightIcon, ChartBarIcon, StorefrontIcon } from '@/components/icons';
import { StatTile, StockBar } from '@/components/Meters';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { StatusPill } from '@/components/StatusPill';
import { TextLink } from '@/components/TextLink';
import { Touchable } from '@/components/Touchable';
import type { OrderStatus } from '@/data/types';
import { QueryError } from '@/features/catalog/QueryError';
import {
  filterSalesByPeriod,
  summarizeSales,
  useSalesLines,
  type DashboardPeriod,
  type RankedSales,
} from '@/features/dashboard/api';
import { TabNav } from '@/features/nav/TabNav';
import { ORDER_STATUS_INFO, useOwnerOrders } from '@/features/orders/api';
import { available, isLowStock, useOwnerProducts } from '@/features/owner/api';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { formatRupiah } from '@/lib/format';
import { addMonths, currentMonth, monthLabel } from '@/lib/month';
import { colors, radius, space } from '@/theme/tokens';

const STATUS_ORDER: OrderStatus[] = [
  'menunggu_pembayaran',
  'menunggu_konfirmasi',
  'dibayar',
  'diproses',
  'dikirim',
  'selesai',
  'dibatalkan',
];

function ActionRow({ label, hint, count, href }: { label: string; hint: string; count: number; href: Href }) {
  return (
    <Touchable role="link" aria-label={`${label}, ${count}`} onPress={() => router.push(href)}
      style={({ hovered }) => [styles.actionRow, hovered && styles.hover]}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="body">{label}</AppText>
        <AppText variant="meta" tone="mute">{hint}</AppText>
      </View>
      <StatusPill label={String(count)} action={count > 0} />
      <CaretRightIcon size={18} color={colors.mute} aria-hidden />
    </Touchable>
  );
}

function RankedList({ items }: { items: RankedSales[] }) {
  return (
    <View style={styles.rankList}>
      {items.map((item) => (
        <View key={item.name} style={styles.rankItem}>
          <View style={styles.rankHead}>
            <AppText variant="body" style={{ flex: 1 }} numberOfLines={1}>{item.name}</AppText>
            <AppText variant="price" tone="goldDeep">{formatRupiah(item.revenue)}</AppText>
          </View>
          <View style={styles.barTrack} aria-hidden>
            <View style={[styles.barFill, { width: `${Math.max(item.share * 100, 6)}%` }]} />
          </View>
          <AppText variant="meta" tone="mute">{item.units} pcs terjual</AppText>
        </View>
      ))}
    </View>
  );
}

function DashboardPanel() {
  const sales = useSalesLines();
  const orders = useOwnerOrders();
  const products = useOwnerProducts();
  const [period, setPeriod] = useState<DashboardPeriod>('bulan_ini');
  const [nowMonth] = useState(() => currentMonth());
  const prevMonth = addMonths(nowMonth, -1);

  const periodLines = useMemo(
    () => filterSalesByPeriod(sales.data ?? [], period, nowMonth),
    [sales.data, period, nowMonth],
  );
  const summary = useMemo(() => summarizeSales(periodLines), [periodLines]);

  const orderList = useMemo(() => orders.data ?? [], [orders.data]);
  const productList = useMemo(() => products.data ?? [], [products.data]);

  const statusCounts = useMemo(() => {
    const map: Record<OrderStatus, number> = {
      menunggu_pembayaran: 0,
      menunggu_konfirmasi: 0,
      dibayar: 0,
      diproses: 0,
      dikirim: 0,
      selesai: 0,
      dibatalkan: 0,
    };
    for (const o of orderList) map[o.status] = (map[o.status] ?? 0) + 1;
    return map;
  }, [orderList]);

  const unpaidTotal = useMemo(
    () => orderList.filter((o) => o.status === 'menunggu_pembayaran').reduce((sum, o) => sum + o.total, 0),
    [orderList],
  );

  const lowVariants = useMemo(() => {
    const out: { productId: string; productName: string; label: string; free: number; threshold: number }[] = [];
    for (const p of productList) {
      if (!p.isActive) continue;
      for (const v of p.variants) {
        const free = available(v);
        if (free <= p.lowStockThreshold) {
          out.push({ productId: p.id, productName: p.name, label: v.label, free, threshold: p.lowStockThreshold });
        }
      }
    }
    return out.sort((a, b) => a.free - b.free);
  }, [productList]);

  const lowProductCount = useMemo(() => productList.filter(isLowStock).length, [productList]);
  const needReview = statusCounts.menunggu_konfirmasi;
  const needShip = statusCounts.dibayar + statusCounts.diproses;
  const totalActions = needReview + needShip + lowProductCount;

  const refreshing = sales.isRefetching || orders.isRefetching || products.isRefetching;
  const refresh = () => { sales.refetch(); orders.refetch(); products.refetch(); };

  const periodTitle = period === 'bulan_ini'
    ? monthLabel(nowMonth)
    : period === 'bulan_lalu'
      ? monthLabel(prevMonth)
      : 'Semua waktu';

  return (
    <Screen label="Dashboard penjualan" footer={<TabNav />} refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="greeting" role="heading" aria-level={1}>Dashboard</AppText>
          <AppText variant="meta" tone="mute">Ringkasan toko · {monthLabel(nowMonth)}</AppText>
        </View>
        <Touchable role="link" aria-label="Lihat tampilan toko pelanggan" onPress={() => router.push('/')}
          style={({ hovered }) => [styles.storeChip, hovered && styles.hover]}>
          <StorefrontIcon size={16} color={colors.ink} aria-hidden />
          <AppText variant="link">Lihat toko</AppText>
        </Touchable>
      </View>

      {/* 1. Keputusan utama: apa yang perlu ditangani sekarang */}
      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Perlu ditangani</AppText>
        {orders.isPending && products.isPending ? (
          <View style={styles.skeleton} aria-busy aria-label="Memuat antrean tindakan" />
        ) : orders.isError && !orders.data ? (
          <QueryError title="Data pesanan belum termuat" error={orders.error} onRetry={() => { orders.refetch(); }} />
        ) : totalActions === 0 ? (
          <View style={styles.calmCard}>
            <AppText variant="body">Semua pesanan yang masuk dan stok produk aktif dalam kondisi aman.</AppText>
          </View>
        ) : (
          <View style={{ gap: space.sm }}>
            <ActionRow
              label="Cek bukti transfer"
              hint="Pesanan menunggu konfirmasi pembayaran"
              count={needReview}
              href="/kelola/pesanan"
            />
            <ActionRow
              label="Siapkan dan kirim pesanan"
              hint="Pesanan sudah dibayar atau sedang dikemas"
              count={needShip}
              href="/kelola/pesanan"
            />
            <ActionRow
              label="Produk stok rendah"
              hint="Varian aktif di bawah batas stok"
              count={lowProductCount}
              href="/kelola/produk"
            />
          </View>
        )}
      </View>

      {/* 2. Penjualan nyata berdasarkan periode */}
      <View style={styles.section}>
        <View style={{ gap: space.xs }}>
          <AppText variant="section" role="heading" aria-level={2}>Penjualan produk</AppText>
          <AppText variant="meta" tone="mute">
            Dihitung dari pesanan Dibayar sampai Selesai (tidak termasuk ongkos kirim).
          </AppText>
        </View>

        <View role="tablist" aria-label="Periode penjualan" style={styles.filters}>
          <Chip label={monthLabel(nowMonth)} selected={period === 'bulan_ini'} onPress={() => setPeriod('bulan_ini')} />
          <Chip label={monthLabel(prevMonth)} selected={period === 'bulan_lalu'} onPress={() => setPeriod('bulan_lalu')} />
          <Chip label="Semua waktu" selected={period === 'semua'} onPress={() => setPeriod('semua')} />
        </View>

        {sales.isPending && !sales.data ? (
          <View style={styles.skeleton} aria-busy aria-label="Memuat data penjualan" />
        ) : sales.isError && !sales.data ? (
          <QueryError title="Data penjualan belum termuat" error={sales.error} onRetry={() => { sales.refetch(); }} />
        ) : (
          <View style={{ gap: space.md }}>
            <StatTile
              label={`Penjualan ${periodTitle}`}
              value={formatRupiah(summary.revenue)}
              note={summary.orderCount > 0
                ? `${summary.orderCount} pesanan dibayar · rata-rata ${formatRupiah(summary.averageOrder)} per pesanan`
                : 'Belum ada pesanan dibayar pada periode ini'}
            />
            <View style={styles.row2}>
              <StatTile
                label="Item terjual"
                value={String(summary.unitsSold)}
                note={periodTitle}
              />
              <StatTile
                label="Menunggu bayar"
                value={String(statusCounts.menunggu_pembayaran)}
                note={unpaidTotal > 0 ? formatRupiah(unpaidTotal) : 'Belum ada tagihan aktif'}
              />
            </View>
          </View>
        )}
      </View>

      {/* 3. Produk terlaris */}
      <View style={styles.section}>
        <AppText variant="section" role="heading" aria-level={2}>Produk terlaris ({periodTitle})</AppText>
        {sales.isPending && !sales.data ? (
          <View style={styles.skeleton} aria-busy aria-label="Memuat produk terlaris" />
        ) : summary.topProducts.length === 0 ? (
          <StateView
            kind="empty"
            icon={<ChartBarIcon size={28} color={colors.goldDeep} />}
            title="Belum ada penjualan produk"
            message="Daftar produk terlaris muncul otomatis setelah pembayaran pesanan dikonfirmasi."
            actionLabel="Buka daftar pesanan"
            onAction={() => router.push('/kelola/pesanan')}
          />
        ) : (
          <View style={styles.card}>
            <RankedList items={summary.topProducts} />
          </View>
        )}
      </View>

      {/* 4. Penjualan per kategori */}
      {summary.topCategories.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="section" role="heading" aria-level={2}>Penjualan per kategori</AppText>
          <View style={styles.card}>
            <RankedList items={summary.topCategories} />
          </View>
        </View>
      ) : null}

      {/* 5. Ringkasan status pesanan */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AppText variant="section" role="heading" aria-level={2}>Status semua pesanan</AppText>
          <TextLink href="/kelola/pesanan" label="Lihat semua" />
        </View>
        <View style={styles.card}>
          {STATUS_ORDER.map((st, idx) => (
            <View key={st} style={[styles.statusRow, idx < STATUS_ORDER.length - 1 && styles.rowDivider]}>
              <AppText variant="body">{ORDER_STATUS_INFO[st].label}</AppText>
              <AppText variant="price" tone={statusCounts[st] > 0 && ORDER_STATUS_INFO[st].ownerAction ? 'goldDeep' : 'ink'}>
                {statusCounts[st]}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      {/* 6. Stok yang perlu dibuat lagi */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AppText variant="section" role="heading" aria-level={2}>Perlu diproduksi lagi</AppText>
          <TextLink href="/kelola/produk" label="Kelola stok" />
        </View>
        {products.isPending && !products.data ? (
          <View style={styles.skeleton} aria-busy aria-label="Memuat stok produk" />
        ) : lowVariants.length === 0 ? (
          <View style={styles.calmCard}>
            <AppText variant="body" tone="mute">Semua varian produk aktif berada di atas batas stok rendah.</AppText>
          </View>
        ) : (
          <View style={styles.card}>
            {lowVariants.slice(0, 6).map((v, idx) => (
              <View key={`${v.productId}-${v.label}`} style={[styles.stockItem, idx < Math.min(lowVariants.length, 6) - 1 && styles.rowDivider]}>
                <View style={{ gap: 2 }}>
                  <AppText variant="cardName">{v.productName}</AppText>
                  <AppText variant="meta" tone="mute">{v.label}</AppText>
                </View>
                <StockBar stock={v.free} capacity={Math.max(v.threshold * 3, 10)} threshold={v.threshold} />
              </View>
            ))}
            {lowVariants.length > 6 ? (
              <AppText variant="meta" tone="mute">+{lowVariants.length - 6} varian stok rendah lainnya di halaman Produk.</AppText>
            ) : null}
          </View>
        )}
      </View>
    </Screen>
  );
}

export default function OwnerDashboardScreen() {
  return <RequireOwner><DashboardPanel /></RequireOwner>;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  storeChip: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.xs,
    backgroundColor: colors.paper, borderRadius: radius.pill, paddingHorizontal: space.md,
    borderWidth: 1, borderColor: colors.line,
  },
  section: { gap: space.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  row2: { flexDirection: 'row', gap: space.md },
  skeleton: { height: 140, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  calmCard: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  actionRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64,
    backgroundColor: colors.paper, borderRadius: radius.card, paddingHorizontal: space.lg, paddingVertical: space.md,
  },
  hover: { backgroundColor: '#FFFDF8' },
  rankList: { gap: space.md },
  rankItem: { gap: space.xs },
  rankHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md },
  barTrack: { height: 6, borderRadius: radius.pill, backgroundColor: colors.sand, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.gold },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.xs },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingBottom: space.md },
  stockItem: { gap: space.sm },
});
