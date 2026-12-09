import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { CheckCircleIcon, ClockIcon, CopyIcon, PackageIcon, ReceiptIcon, TruckIcon, XCircleIcon } from '@/components/icons';
import { StatusPill } from '@/components/StatusPill';
import type { Order, OrderStatus } from '@/data/types';
import { copyText } from '@/lib/copy';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';
import { ORDER_STATUS_INFO, usePaymentProofUrl } from './api';

export function OrderStatusBadge({ status, viewer }: { status: OrderStatus; viewer: 'customer' | 'owner' }) {
  const info = ORDER_STATUS_INFO[status];
  const action = viewer === 'owner' ? !!info.ownerAction : !!info.customerAction;
  const iconColor = action ? colors.night : colors.ink;
  const icon = status === 'menunggu_pembayaran' ? <ClockIcon size={12} color={iconColor} />
    : status === 'menunggu_konfirmasi' ? <ReceiptIcon size={12} color={iconColor} />
      : status === 'dibayar' || status === 'diproses' ? <PackageIcon size={12} color={iconColor} />
        : status === 'dikirim' ? <TruckIcon size={12} color={iconColor} />
          : status === 'selesai' ? <CheckCircleIcon size={12} color={iconColor} />
            : <XCircleIcon size={12} color={iconColor} />;
  return <StatusPill label={info.label} icon={icon} action={action} />;
}

export function OrderItemsCard({ order }: { order: Order }) {
  return (
    <View style={styles.card}>
      <AppText variant="cardName" role="heading" aria-level={2}>Rincian produk</AppText>
      <View style={styles.list}>
        {order.items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="body">{item.productName}</AppText>
              <AppText variant="meta" tone="mute">
                {item.variantLabel} · {item.quantity} x {formatRupiah(item.unitPrice)}
              </AppText>
            </View>
            <AppText variant="price">{formatRupiah(item.unitPrice * item.quantity)}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.totals}>
        <View style={styles.sumRow}>
          <AppText variant="body" tone="mute">Subtotal</AppText>
          <AppText variant="body">{formatRupiah(order.subtotal)}</AppText>
        </View>
        <View style={styles.sumRow}>
          <AppText variant="body" tone="mute">Ongkos kirim ({order.courier} {order.courierService})</AppText>
          <AppText variant="body">{formatRupiah(order.shippingCost)}</AppText>
        </View>
        <View style={[styles.sumRow, styles.totalFinal]}>
          <AppText variant="cardName">Total</AppText>
          <AppText variant="priceDisplay" style={styles.totalValue}>{formatRupiah(order.total)}</AppText>
        </View>
      </View>
    </View>
  );
}

export function OrderShippingCard({ order }: { order: Order }) {
  const [copied, setCopied] = useState(false);

  const onCopyTracking = async () => {
    if (!order.trackingNumber) return;
    const ok = await copyText(order.trackingNumber);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <View style={styles.card}>
      <AppText variant="cardName" role="heading" aria-level={2}>Pengiriman</AppText>
      <View style={{ gap: 2 }}>
        <AppText variant="body">{order.shipRecipient}</AppText>
        <AppText variant="meta" tone="mute">{order.shipPhone}</AppText>
        <AppText variant="body" tone="mute">
          {order.shipStreet}, {order.shipCity} {order.shipPostalCode}
        </AppText>
      </View>
      <View style={styles.divider} />
      <View style={styles.sumRow}>
        <AppText variant="meta" tone="mute">Kurir</AppText>
        <AppText variant="body">{order.courier} {order.courierService}</AppText>
      </View>
      {order.trackingNumber ? (
        <View style={{ gap: space.sm }}>
          <View style={styles.sumRow}>
            <AppText variant="meta" tone="mute">Nomor resi</AppText>
            <AppText variant="cardName">{order.trackingNumber}</AppText>
          </View>
          <Button
            label={copied ? 'Nomor resi disalin' : 'Salin nomor resi'}
            kind="secondary"
            compact
            icon={<CopyIcon size={16} color={colors.ink} />}
            onPress={onCopyTracking}
            style={{ alignSelf: 'flex-start' }}
          />
        </View>
      ) : null}
      {order.note ? (
        <>
          <View style={styles.divider} />
          <View style={{ gap: 2 }}>
            <AppText variant="meta" tone="mute">Catatan pembeli</AppText>
            <AppText variant="body">{order.note}</AppText>
          </View>
        </>
      ) : null}
    </View>
  );
}

export function PaymentProofCard({ path, title = 'Bukti transfer' }: { path: string; title?: string }) {
  const q = usePaymentProofUrl(path);
  return (
    <View style={styles.card}>
      <AppText variant="cardName" role="heading" aria-level={2}>{title}</AppText>
      {q.isPending ? (
        <View style={styles.proofSkeleton} aria-busy aria-label="Memuat bukti transfer" />
      ) : q.isError || !q.data ? (
        <View style={{ gap: space.sm }}>
          <AppText variant="body" tone="danger">Foto bukti transfer belum termuat. Periksa koneksi, lalu coba lagi.</AppText>
          <Button label="Muat ulang foto" kind="secondary" compact onPress={() => { q.refetch(); }} style={{ alignSelf: 'flex-start' }} />
        </View>
      ) : (
        <Image source={{ uri: q.data }} style={styles.proofImg} contentFit="contain" accessibilityLabel="Foto bukti transfer" />
      )}
    </View>
  );
}

export function OrderHistoryCard({ order }: { order: Order }) {
  if (!order.history.length) return null;
  return (
    <View style={styles.card}>
      <AppText variant="cardName" role="heading" aria-level={2}>Riwayat status</AppText>
      <View style={{ gap: space.sm }} role="list">
        {order.history.map((h) => (
          <View key={h.id} style={styles.histRow} role="listitem">
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="body">{ORDER_STATUS_INFO[h.toStatus]?.label ?? h.toStatus}</AppText>
              {h.note ? <AppText variant="meta" tone="mute">{h.note}</AppText> : null}
              <AppText variant="meta" tone="mute">{formatDateTime(h.createdAt)}</AppText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  list: { gap: space.sm },
  itemRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, paddingBottom: space.sm,
    borderBottomWidth: 1, borderBottomColor: colors.line,
  },
  totals: { gap: space.xs },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md },
  totalFinal: { paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.line, marginTop: space.xs },
  totalValue: { fontSize: 24, lineHeight: 30, color: colors.goldDeep },
  divider: { height: 1, backgroundColor: colors.line },
  proofSkeleton: { height: 220, borderRadius: radius.photo, backgroundColor: '#F1EADB' },
  proofImg: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.photo, backgroundColor: colors.sand },
  histRow: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingBottom: space.sm },
});
