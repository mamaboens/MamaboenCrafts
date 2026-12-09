import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { BankIcon, CopyIcon, UploadSimpleIcon } from '@/components/icons';
import { OrderStepper } from '@/components/Meters';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { RequireAuth } from '@/features/account/RequireAuth';
import { useAuth } from '@/features/auth/AuthProvider';
import { useStoreProfile } from '@/features/catalog/api';
import { QueryError } from '@/features/catalog/QueryError';
import {
  ORDER_STATUS_INFO,
  orderError,
  uploadPaymentProof,
  useCancelOrder,
  useConfirmReceived,
  useOrderDetail,
  useSubmitPaymentProof,
} from '@/features/orders/api';
import {
  OrderHistoryCard,
  OrderItemsCard,
  OrderShippingCard,
  OrderStatusBadge,
  PaymentProofCard,
} from '@/features/orders/OrderSections';
import { copyText } from '@/lib/copy';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

function OrderDetailContent() {
  const { id, baru } = useLocalSearchParams<{ id: string; baru?: string }>();
  const { session } = useAuth();
  const q = useOrderDetail(id);
  const store = useStoreProfile();
  const submitProof = useSubmitPaymentProof();
  const cancel = useCancelOrder();
  const confirm = useConfirmReceived();

  const [uploading, setUploading] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean }>({ text: '', ok: true });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const order = q.data;

  const pickAndUploadProof = async () => {
    if (!session || !order) return;
    setFeedback({ text: '', ok: true });
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: false,
      quality: 1,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    setUploading(true);
    try {
      const path = await uploadPaymentProof(session.user.id, order.id, a.uri, a.width, a.height);
      await submitProof.mutateAsync({ orderId: order.id, path });
      setFeedback({ text: 'Bukti transfer terkirim. Pemilik toko akan memeriksa pembayaranmu.', ok: true });
    } catch (err) {
      setFeedback({ text: orderError(err, 'Bukti transfer gagal dikirim. Periksa koneksi, lalu coba lagi.'), ok: false });
    } finally {
      setUploading(false);
    }
  };

  const onCopyAccount = async () => {
    const num = store.data?.bankAccountNumber;
    if (!num) return;
    const ok = await copyText(num);
    if (ok) {
      setCopiedBank(true);
      setTimeout(() => setCopiedBank(false), 2500);
    }
  };

  if (q.isPending && !order) {
    return (
      <Screen label="Detail pesanan">
        <PageHeader title="Detail pesanan" fallback="/pesanan" />
        <View style={styles.skeleton} aria-busy aria-label="Memuat detail pesanan" />
      </Screen>
    );
  }
  if (q.isError && !order) {
    return (
      <Screen label="Detail pesanan">
        <PageHeader title="Detail pesanan" fallback="/pesanan" />
        <QueryError title="Pesanan belum termuat" error={q.error} onRetry={() => { q.refetch(); }} />
      </Screen>
    );
  }
  if (!order) {
    return (
      <Screen label="Pesanan tidak ditemukan">
        <PageHeader title="Detail pesanan" fallback="/pesanan" />
        <StateView kind="empty" title="Pesanan tidak ditemukan"
          message="Tautan pesanan ini tidak ditemukan di akunmu."
          actionLabel="Lihat semua pesanan" onAction={() => router.replace('/pesanan')} />
      </Screen>
    );
  }

  const step = ORDER_STATUS_INFO[order.status].step;
  const expired = order.status === 'menunggu_pembayaran' && new Date(order.payBefore).getTime() <= now;
  const canUpload = order.status === 'menunggu_pembayaran' && !expired;
  const canCancel = order.status === 'menunggu_pembayaran' || order.status === 'menunggu_konfirmasi';
  const hasBank = Boolean(store.data?.bankName && store.data?.bankAccountNumber);

  return (
    <Screen label={`Pesanan ${order.orderNumber}`} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }}>
      <PageHeader title={order.orderNumber} fallback="/pesanan" />

      {/* Momen pesanan berhasil dibuat (DESIGN.md: forest untuk layar konfirmasi pesanan). */}
      {baru === '1' && order.status === 'menunggu_pembayaran' ? (
        <View style={styles.hero}>
          <AppText variant="productTitle" tone="ivory">Pesanan dibuat</AppText>
          <AppText variant="body" tone="ivory">
            Stok sudah kami kunci untukmu. Transfer {formatRupiah(order.total)} sebelum {formatDateTime(order.payBefore)}, lalu unggah bukti transfer di bawah.
          </AppText>
        </View>
      ) : null}

      <View style={styles.statusCard}>
        <View style={styles.statusHead}>
          <OrderStatusBadge status={order.status} viewer="customer" />
          <AppText variant="meta" tone="mute">{formatDateTime(order.createdAt)}</AppText>
        </View>
        {step ? <OrderStepper current={step} /> : (
          <View style={{ gap: space.xs }}>
            <AppText variant="body">Pesanan ini dibatalkan.</AppText>
            {order.rejectReason ? <AppText variant="meta" tone="mute">Alasan: {order.rejectReason}</AppText> : null}
          </View>
        )}
      </View>

      {order.status === 'menunggu_pembayaran' && order.rejectReason ? (
        <View style={styles.alertBox} role="alert">
          <AppText variant="cardName" tone="danger">Bukti transfer sebelumnya ditolak</AppText>
          <AppText variant="body">{order.rejectReason}</AppText>
          <AppText variant="meta" tone="mute">Unggah ulang foto bukti transfer yang jelas sebelum {formatDateTime(order.payBefore)}.</AppText>
        </View>
      ) : null}

      {feedback.text ? (
        <AppText variant="body" tone={feedback.ok ? 'success' : 'danger'} role={feedback.ok ? 'status' : 'alert'}>
          {feedback.text}
        </AppText>
      ) : null}

      {/* Instruksi transfer & unggah bukti */}
      {order.status === 'menunggu_pembayaran' || order.status === 'menunggu_konfirmasi' ? (
        <View style={styles.card}>
          <View style={styles.bankHead}>
            <BankIcon size={20} color={colors.goldDeep} aria-hidden />
            <AppText variant="cardName" role="heading" aria-level={2}>Transfer bank</AppText>
          </View>
          {hasBank ? (
            <View style={{ gap: space.xs }}>
              <AppText variant="meta" tone="mute">{store.data?.bankName}</AppText>
              <AppText variant="priceDisplay" style={styles.bankNum}>{store.data?.bankAccountNumber}</AppText>
              {store.data?.bankAccountName ? (
                <AppText variant="body" tone="mute">a.n. {store.data.bankAccountName}</AppText>
              ) : null}
              <Button
                label={copiedBank ? 'Nomor rekening disalin' : 'Salin nomor rekening'}
                kind="secondary"
                compact
                icon={<CopyIcon size={16} color={colors.ink} />}
                onPress={onCopyAccount}
                style={{ alignSelf: 'flex-start', marginTop: space.xs }}
              />
            </View>
          ) : (
            <AppText variant="body" tone="mute">
              Informasi rekening transfer sedang disiapkan pemilik toko. Kamu bisa menghubungi toko lewat halaman Tentang.
            </AppText>
          )}
          <View style={styles.divider} />
          <View style={styles.sumRow}>
            <AppText variant="body" tone="mute">Jumlah transfer</AppText>
            <AppText variant="price" tone="goldDeep">{formatRupiah(order.total)}</AppText>
          </View>
          {order.status === 'menunggu_pembayaran' ? (
            <AppText variant="meta" tone={expired ? 'danger' : 'mute'}>
              {expired
                ? 'Batas waktu pembayaran sudah lewat. Buat pesanan baru bila masih ingin membeli.'
                : `Batas pembayaran: ${formatDateTime(order.payBefore)}`}
            </AppText>
          ) : (
            <AppText variant="meta" tone="mute">Bukti transfer sedang diperiksa oleh pemilik toko.</AppText>
          )}
          {canUpload ? (
            <Button
              label={order.paymentProofPath ? 'Unggah ulang bukti transfer' : 'Unggah bukti transfer'}
              icon={<UploadSimpleIcon size={18} color={colors.night} />}
              loading={uploading || submitProof.isPending}
              onPress={pickAndUploadProof}
              full
            />
          ) : null}
        </View>
      ) : null}

      {order.paymentProofPath ? <PaymentProofCard path={order.paymentProofPath} /> : null}

      {order.status === 'dikirim' ? (
        <View style={styles.card}>
          <AppText variant="cardName">Paket sudah sampai?</AppText>
          <AppText variant="body" tone="mute">Konfirmasi jika pesanan sudah kamu terima dengan baik.</AppText>
          <Button
            label="Pesanan sudah diterima"
            loading={confirm.isPending}
            onPress={() => confirm.mutate(order.id, {
              onSuccess: () => setFeedback({ text: 'Terima kasih, pesanan ditandai selesai.', ok: true }),
              onError: (err) => setFeedback({ text: orderError(err, 'Gagal menandai pesanan diterima.'), ok: false }),
            })}
            full
          />
        </View>
      ) : null}

      <OrderItemsCard order={order} />
      <OrderShippingCard order={order} />
      <OrderHistoryCard order={order} />

      {canCancel ? (
        <View style={styles.cancelZone}>
          {confirmCancel ? (
            <View style={{ gap: space.md }} role="alert">
              <AppText variant="body">Batalkan pesanan {order.orderNumber}? Stok akan dikembalikan ke toko.</AppText>
              <View style={styles.row}>
                <Button label="Kembali" kind="secondary" compact onPress={() => setConfirmCancel(false)} />
                <Button
                  label="Ya, batalkan"
                  kind="secondary"
                  compact
                  loading={cancel.isPending}
                  onPress={() => cancel.mutate(order.id, {
                    onSuccess: () => {
                      setConfirmCancel(false);
                      setFeedback({ text: 'Pesanan dibatalkan.', ok: true });
                    },
                    onError: (err) => {
                      setConfirmCancel(false);
                      setFeedback({ text: orderError(err, 'Pesanan gagal dibatalkan.'), ok: false });
                    },
                  })}
                />
              </View>
            </View>
          ) : (
            <Button label="Batalkan pesanan" kind="secondary" full onPress={() => setConfirmCancel(true)} />
          )}
        </View>
      ) : null}
    </Screen>
  );
}

export default function CustomerOrderDetailScreen() {
  return <RequireAuth><OrderDetailContent /></RequireAuth>;
}

const styles = StyleSheet.create({
  skeleton: { height: 260, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  hero: { backgroundColor: colors.forest, borderRadius: radius.banner, padding: space.xl, gap: space.sm },
  statusCard: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  statusHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  alertBox: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.xs, borderWidth: 1, borderColor: colors.danger },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  bankHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  bankNum: { fontSize: 22, lineHeight: 28 },
  divider: { height: 1, backgroundColor: colors.line },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md },
  cancelZone: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.xl },
  row: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
});
