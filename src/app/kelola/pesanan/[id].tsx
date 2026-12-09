import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { WhatsappLogoIcon } from '@/components/icons';
import { OrderStepper } from '@/components/Meters';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { TextField } from '@/components/TextField';
import { QueryError } from '@/features/catalog/QueryError';
import {
  ORDER_STATUS_INFO,
  orderError,
  useAdvanceOrder,
  useOrderDetail,
  useReviewPayment,
} from '@/features/orders/api';
import {
  OrderHistoryCard,
  OrderItemsCard,
  OrderShippingCard,
  OrderStatusBadge,
  PaymentProofCard,
} from '@/features/orders/OrderSections';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

function waUrl(phone: string, orderNumber: string) {
  const digits = phone.replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${digits}?text=${encodeURIComponent(`Halo, terkait pesanan ${orderNumber} di Mamaboen Crafts.`)}`;
}

function OwnerOrderDetailContent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useOrderDetail(id);
  const review = useReviewPayment();
  const advance = useAdvanceOrder();

  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [tracking, setTracking] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean }>({ text: '', ok: true });

  const order = q.data;

  if (q.isPending && !order) {
    return (
      <Screen label="Detail pesanan">
        <PageHeader title="Detail pesanan" fallback="/kelola/pesanan" />
        <View style={styles.skeleton} aria-busy aria-label="Memuat detail pesanan" />
      </Screen>
    );
  }
  if (q.isError && !order) {
    return (
      <Screen label="Detail pesanan">
        <PageHeader title="Detail pesanan" fallback="/kelola/pesanan" />
        <QueryError title="Pesanan belum termuat" error={q.error} onRetry={() => { q.refetch(); }} />
      </Screen>
    );
  }
  if (!order) {
    return (
      <Screen label="Pesanan tidak ditemukan">
        <PageHeader title="Detail pesanan" fallback="/kelola/pesanan" />
        <StateView kind="empty" title="Pesanan tidak ditemukan"
          message="Pesanan ini tidak ditemukan di sistem."
          actionLabel="Kembali ke daftar pesanan" onAction={() => router.replace('/kelola/pesanan')} />
      </Screen>
    );
  }

  const step = ORDER_STATUS_INFO[order.status].step;
  const phone = order.customerWhatsapp || order.shipPhone;

  const approvePayment = () => {
    setFeedback({ text: '', ok: true });
    review.mutate({ orderId: order.id, approve: true }, {
      onSuccess: () => {
        setRejecting(false);
        setFeedback({ text: 'Pembayaran dikonfirmasi. Stok produk otomatis dipotong.', ok: true });
      },
      onError: (err) => setFeedback({ text: orderError(err, 'Gagal mengonfirmasi pembayaran.'), ok: false }),
    });
  };

  const submitReject = () => {
    if (rejectReason.trim().length < 4) {
      setFieldError('Tulis alasan penolakan yang jelas supaya pelanggan tahu apa yang perlu diperbaiki.');
      return;
    }
    setFieldError('');
    setFeedback({ text: '', ok: true });
    review.mutate({ orderId: order.id, approve: false, reason: rejectReason }, {
      onSuccess: () => {
        setRejecting(false);
        setRejectReason('');
        setFeedback({ text: 'Bukti transfer ditolak. Pelanggan diberi waktu 24 jam untuk mengunggah ulang.', ok: true });
      },
      onError: (err) => setFeedback({ text: orderError(err, 'Gagal menolak bukti transfer.'), ok: false }),
    });
  };

  const startProcessing = () => {
    setFeedback({ text: '', ok: true });
    advance.mutate({ orderId: order.id }, {
      onSuccess: () => setFeedback({ text: 'Pesanan ditandai sedang diproses.', ok: true }),
      onError: (err) => setFeedback({ text: orderError(err, 'Gagal memperbarui status pesanan.'), ok: false }),
    });
  };

  const submitShipping = () => {
    if (tracking.trim().length < 4) {
      setFieldError('Isi nomor resi pengiriman.');
      return;
    }
    setFieldError('');
    setFeedback({ text: '', ok: true });
    advance.mutate({ orderId: order.id, trackingNumber: tracking }, {
      onSuccess: () => {
        setTracking('');
        setFeedback({ text: 'Nomor resi tersimpan dan pesanan ditandai dikirim.', ok: true });
      },
      onError: (err) => setFeedback({ text: orderError(err, 'Gagal mengirim pesanan.'), ok: false }),
    });
  };

  const markCompleted = () => {
    setFeedback({ text: '', ok: true });
    advance.mutate({ orderId: order.id }, {
      onSuccess: () => setFeedback({ text: 'Pesanan ditandai selesai.', ok: true }),
      onError: (err) => setFeedback({ text: orderError(err, 'Gagal menandai pesanan selesai.'), ok: false }),
    });
  };

  return (
    <Screen label={`Kelola ${order.orderNumber}`} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }}>
      <PageHeader title={order.orderNumber} fallback="/kelola/pesanan" />

      <View style={styles.card}>
        <View style={styles.statusHead}>
          <OrderStatusBadge status={order.status} viewer="owner" />
          <AppText variant="meta" tone="mute">{formatDateTime(order.createdAt)}</AppText>
        </View>
        {step ? <OrderStepper current={step} /> : (
          <View style={{ gap: space.xs }}>
            <AppText variant="body">Pesanan dibatalkan.</AppText>
            {order.rejectReason ? <AppText variant="meta" tone="mute">Alasan: {order.rejectReason}</AppText> : null}
          </View>
        )}
      </View>

      {feedback.text ? (
        <AppText variant="body" tone={feedback.ok ? 'success' : 'danger'} role={feedback.ok ? 'status' : 'alert'}>
          {feedback.text}
        </AppText>
      ) : null}

      {/* Aksi pemilik sesuai status */}
      {order.status === 'menunggu_pembayaran' ? (
        <View style={styles.card}>
          <AppText variant="cardName">Menunggu transfer pembeli</AppText>
          <AppText variant="body" tone="mute">
            Total {formatRupiah(order.total)}. Batas pembayaran sampai {formatDateTime(order.payBefore)}.
          </AppText>
        </View>
      ) : null}

      {order.paymentProofPath ? <PaymentProofCard path={order.paymentProofPath} title="Bukti transfer pembeli" /> : null}

      {order.status === 'menunggu_konfirmasi' ? (
        <View style={styles.card}>
          <AppText variant="cardName" role="heading" aria-level={2}>Periksa pembayaran</AppText>
          <AppText variant="body" tone="mute">
            Pastikan dana sebesar {formatRupiah(order.total)} sudah masuk ke rekening toko sebelum mengonfirmasi.
          </AppText>
          <Button label="Konfirmasi pembayaran" loading={review.isPending} onPress={approvePayment} full />
          {rejecting ? (
            <View style={{ gap: space.md }} role="group" aria-label="Alasan penolakan bukti transfer">
              <TextField
                label="Alasan penolakan"
                value={rejectReason}
                onChangeText={(t) => { setRejectReason(t); setFieldError(''); }}
                multiline
                numberOfLines={2}
                maxLength={200}
                error={fieldError}
                placeholder="Contoh: foto buram, atau nominal transfer belum sesuai"
              />
              <View style={styles.row}>
                <Button label="Batal" kind="secondary" compact onPress={() => { setRejecting(false); setFieldError(''); }} />
                <Button label="Kirim penolakan" kind="secondary" compact loading={review.isPending} onPress={submitReject} />
              </View>
            </View>
          ) : (
            <Button label="Tolak bukti transfer" kind="secondary" full onPress={() => setRejecting(true)} />
          )}
        </View>
      ) : null}

      {order.status === 'dibayar' ? (
        <View style={styles.card}>
          <AppText variant="cardName" role="heading" aria-level={2}>Siapkan pesanan</AppText>
          <AppText variant="body" tone="mute">Pembayaran sudah dikonfirmasi. Mulai kemas produk dan ubah status menjadi Diproses.</AppText>
          <Button label="Mulai proses pesanan" loading={advance.isPending} onPress={startProcessing} full />
        </View>
      ) : null}

      {order.status === 'diproses' ? (
        <View style={styles.card}>
          <AppText variant="cardName" role="heading" aria-level={2}>Kirim pesanan</AppText>
          <TextField
            label={`Nomor resi (${order.courier} ${order.courierService})`}
            value={tracking}
            onChangeText={(t) => { setTracking(t); setFieldError(''); }}
            autoCapitalize="characters"
            maxLength={60}
            error={fieldError}
            placeholder="Contoh: JP1234567890"
          />
          <Button
            label="Kirim pesanan"
            loading={advance.isPending}
            disabled={!tracking.trim()}
            accessibilityHint={!tracking.trim() ? 'Isi nomor resi dulu' : undefined}
            onPress={submitShipping}
            full
          />
        </View>
      ) : null}

      {order.status === 'dikirim' ? (
        <View style={styles.card}>
          <AppText variant="cardName" role="heading" aria-level={2}>Sedang dalam pengiriman</AppText>
          <AppText variant="body" tone="mute">
            Pelanggan bisa menandai pesanan diterima dari aplikasinya, atau kamu bisa menandainya selesai setelah paket dipastikan tiba.
          </AppText>
          <Button label="Tandai selesai" kind="secondary" loading={advance.isPending} onPress={markCompleted} full />
        </View>
      ) : null}

      {/* Kontak pembeli */}
      <View style={styles.card}>
        <AppText variant="cardName" role="heading" aria-level={2}>Pembeli</AppText>
        <AppText variant="body">{order.customerName || order.shipRecipient}</AppText>
        {phone ? (
          <Button
            label={`Chat WhatsApp ${phone}`}
            kind="secondary"
            compact
            icon={<WhatsappLogoIcon size={18} color={colors.ink} />}
            onPress={() => Linking.openURL(waUrl(phone, order.orderNumber))}
            style={{ alignSelf: 'flex-start' }}
          />
        ) : null}
      </View>

      <OrderItemsCard order={order} />
      <OrderShippingCard order={order} />
      <OrderHistoryCard order={order} />
    </Screen>
  );
}

export default function OwnerOrderDetailScreen() {
  return <RequireOwner><OwnerOrderDetailContent /></RequireOwner>;
}

const styles = StyleSheet.create({
  skeleton: { height: 260, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.md },
  statusHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
});
