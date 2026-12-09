import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { CaretRightIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { Touchable } from '@/components/Touchable';
import { QueryError } from '@/features/catalog/QueryError';
import { usePublicShowcases } from '@/features/showcase/api';
import { currentMonth, monthLabel } from '@/lib/month';
import { colors, radius, space } from '@/theme/tokens';

/** Arsip showcase (PRD P3): bulan berjalan dan bulan-bulan sebelumnya, hanya baca. */
export default function ShowcaseArchiveScreen() {
  const q = usePublicShowcases();
  const now = currentMonth();

  return (
    <Screen label="Arsip showcase">
      <PageHeader title="Showcase" />
      {q.isPending ? (
        <View style={styles.skeleton} aria-busy aria-label="Memuat showcase" />
      ) : q.isError && !q.data ? (
        <QueryError title="Showcase belum termuat" error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <StateView kind="empty" title="Belum ada showcase"
          message="Mamaboen belum memajang showcase bulanan. Produk terbaru tetap bisa dilihat di beranda."
          actionLabel="Ke beranda" onAction={() => router.replace('/')} />
      ) : (
        <View style={styles.list} role="list">
          {q.data.map((s) => (
            <Touchable key={s.month} role="link"
              aria-label={`${monthLabel(s.month)}${s.month === now ? ', bulan ini' : ''}: ${s.theme}`}
              onPress={() => router.push({ pathname: '/showcase/[month]', params: { month: s.month } })}
              style={({ hovered }) => [styles.row, hovered && { backgroundColor: '#FFFDF8' }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="meta" tone={s.month === now ? 'goldDeep' : 'mute'}>
                  {monthLabel(s.month)}{s.month === now ? ' · bulan ini' : ''}
                </AppText>
                <AppText variant="cardName">{s.theme}</AppText>
              </View>
              <CaretRightIcon size={18} color={colors.mute} aria-hidden />
            </Touchable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  skeleton: { height: 200, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  list: { backgroundColor: colors.paper, borderRadius: radius.card, overflow: 'hidden' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, paddingHorizontal: space.lg,
    borderBottomWidth: 1, borderBottomColor: colors.line,
  },
});
