import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { colors, radius, space } from '@/theme/tokens';

/** Bar stok: track pasir, isi emas. Nilai selalu tertulis, bar hanya pendukung. */
export function StockBar({ stock, capacity, threshold }: { stock: number; capacity: number; threshold: number }) {
  const pct = capacity > 0 ? Math.min(stock / capacity, 1) : 0;
  const low = stock <= threshold;
  return (
    <View style={styles.stock} role="progressbar" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={stock}
      aria-label={`Stok ${stock}${low ? ', stok rendah' : ''}`}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%` }]} />
      </View>
      <AppText variant="meta" tone={low ? 'danger' : 'mute'}>
        {stock === 0 ? 'Habis' : low ? `Sisa ${stock}, stok rendah` : `Stok ${stock}`}
      </AppText>
    </View>
  );
}

/** Kartu angka dashboard: angka besar weight 400, label di atas. Angka hanya dari data nyata. */
export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={styles.tile}>
      <AppText variant="meta" tone="mute">{label}</AppText>
      <AppText variant="priceDisplay" style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>{value}</AppText>
      {note ? <AppText variant="meta" tone="mute">{note}</AppText> : null}
    </View>
  );
}

const STEPS = ['Menunggu Pembayaran', 'Menunggu Konfirmasi', 'Dibayar', 'Diproses', 'Dikirim', 'Selesai'] as const;
export type OrderStep = (typeof STEPS)[number];

/** Stepper pelacakan pesanan: tahap selesai terisi emas, tahap sekarang bercincin, sisanya outline. */
export function OrderStepper({ current }: { current: OrderStep }) {
  const idx = STEPS.indexOf(current);
  return (
    <View role="list" aria-label="Status pesanan" style={styles.stepper}>
      {STEPS.map((s, i) => {
        const done = i < idx;
        const now = i === idx;
        return (
          <View key={s} role="listitem" style={styles.stepRow}
            aria-label={`${s}${done ? ', selesai' : now ? ', tahap sekarang' : ''}`}>
            <View style={styles.rail}>
              <View style={[styles.dot, done && styles.dotDone, now && styles.dotNow]} />
              {i < STEPS.length - 1 ? <View style={[styles.line, done && styles.lineDone]} /> : null}
            </View>
            <AppText variant={now ? 'cardName' : 'body'} tone={i > idx ? 'mute' : 'ink'} style={styles.stepText}>{s}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stock: { gap: space.xs, minWidth: 120 },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: colors.sand, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.gold },
  tile: { flex: 1, backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.xs },
  tileValue: { fontSize: 28, lineHeight: 34 },
  stepper: { gap: 0 },
  stepRow: { flexDirection: 'row', gap: space.md, minHeight: 40 },
  rail: { alignItems: 'center', width: 16 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, marginTop: 4 },
  dotDone: { backgroundColor: colors.gold, borderColor: colors.gold },
  dotNow: { width: 16, height: 16, borderRadius: 8, borderWidth: 4, borderColor: colors.gold, backgroundColor: colors.paper, marginTop: 2 },
  line: { flex: 1, width: 2, backgroundColor: colors.line, marginVertical: 2 },
  lineDone: { backgroundColor: colors.gold },
  stepText: { paddingTop: 1 },
});
