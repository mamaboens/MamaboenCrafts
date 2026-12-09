import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { CaretRightIcon } from '@/components/icons';
import { Screen } from '@/components/Screen';
import { StatusPill } from '@/components/StatusPill';
import { Touchable } from '@/components/Touchable';
import type { Showcase } from '@/data/types';
import { QueryError } from '@/features/catalog/QueryError';
import { TabNav } from '@/features/nav/TabNav';
import { RequireOwner } from '@/features/owner/RequireOwner';
import { useShowcases } from '@/features/showcase/api';
import { addMonths, currentMonth, monthLabel } from '@/lib/month';
import { colors, radius, space } from '@/theme/tokens';

const open = (month: string) => router.push({ pathname: '/kelola/showcase/[month]', params: { month } });

function MonthCard({ month, s, tag, cta }: { month: string; s?: Showcase; tag: string; cta: 'primary' | 'secondary' }) {
  return (
    <View style={styles.card}>
      <View style={{ gap: space.xs }}>
        <StatusPill label={tag} action={!s && cta === 'primary'} />
        <AppText variant="section" role="heading" aria-level={2}>{monthLabel(month)}</AppText>
      </View>
      {s ? (
        <>
          <AppText variant="cardName">{s.theme}</AppText>
          <AppText variant="meta" tone="mute">{s.featured.length} produk unggulan, {s.fresh.length} produk baru</AppText>
          <Button label="Ubah showcase" kind="secondary" compact onPress={() => open(month)} style={{ alignSelf: 'flex-start' }} />
        </>
      ) : (
        <>
          <AppText variant="body" tone="mute">
            {cta === 'primary'
              ? 'Belum diatur. Sampai diatur, beranda pelanggan menampilkan produk terbaru.'
              : 'Siapkan dari sekarang. Showcase ini baru tampil ke pelanggan saat bulannya tiba.'}
          </AppText>
          <Button label={`Atur ${monthLabel(month)}`} kind={cta} compact onPress={() => open(month)} style={{ alignSelf: 'flex-start' }} />
        </>
      )}
    </View>
  );
}

function ShowcaseList() {
  const q = useShowcases();
  const now = currentMonth();
  const next = addMonths(now, 1);
  const byMonth = new Map((q.data ?? []).map((s) => [s.month, s]));
  const past = (q.data ?? []).filter((s) => s.month < now);
  const later = (q.data ?? []).filter((s) => s.month > next);

  return (
    <Screen label="Kelola showcase" footer={<TabNav />} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }}>
      <View style={{ gap: space.xs }}>
        <AppText variant="greeting" role="heading" aria-level={1}>Showcase bulanan</AppText>
        <AppText variant="body" tone="mute">Pilih produk unggulan dan produk baru yang dipajang di beranda setiap bulan.</AppText>
      </View>

      {q.isPending ? (
        <View style={styles.skeleton} aria-busy aria-label="Memuat showcase" />
      ) : q.isError && !q.data ? (
        <QueryError title="Showcase belum termuat" error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          <MonthCard month={now} s={byMonth.get(now)} tag="Bulan ini, tampil sekarang" cta="primary" />
          <MonthCard month={next} s={byMonth.get(next)} tag="Bulan depan" cta="secondary" />
          {later.map((s) => <MonthCard key={s.month} month={s.month} s={s} tag="Terjadwal" cta="secondary" />)}

          {past.length ? (
            <View style={{ gap: space.md }}>
              <AppText variant="section" role="heading" aria-level={2}>Arsip</AppText>
              <View style={styles.list}>
                {past.map((s) => (
                  <Touchable key={s.month} role="link" aria-label={`${monthLabel(s.month)}, ${s.theme}`} onPress={() => open(s.month)}
                    style={({ hovered }) => [styles.row, hovered && { backgroundColor: '#FFFDF8' }]}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="body">{monthLabel(s.month)}</AppText>
                      <AppText variant="meta" tone="mute">{s.theme}</AppText>
                    </View>
                    <CaretRightIcon size={18} color={colors.mute} aria-hidden />
                  </Touchable>
                ))}
              </View>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

export default function OwnerShowcaseScreen() {
  return <RequireOwner><ShowcaseList /></RequireOwner>;
}

const styles = StyleSheet.create({
  skeleton: { height: 220, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  list: { backgroundColor: colors.paper, borderRadius: radius.card, overflow: 'hidden' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingHorizontal: space.lg,
    borderBottomWidth: 1, borderBottomColor: colors.line,
  },
});
