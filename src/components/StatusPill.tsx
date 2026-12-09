import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { colors, radius, space } from '@/theme/tokens';

type Props = { label: string; icon?: ReactNode; action?: boolean };

/**
 * Label status (DESIGN.md: ikon + teks dalam pill outline; hanya "perlu tindakan" yang boleh emas).
 * Status selalu tertulis, tidak hanya warna.
 */
export function StatusPill({ label, icon, action }: Props) {
  return (
    <View style={[styles.pill, action ? styles.action : styles.plain]}>
      {icon ? <View aria-hidden>{icon}</View> : null}
      <AppText variant="meta" tone={action ? 'night' : 'ink'} style={action && styles.bold}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'flex-start',
    borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 3, borderWidth: 1,
  },
  plain: { borderColor: colors.field, backgroundColor: colors.paper },
  action: { borderColor: colors.gold, backgroundColor: colors.gold },
  bold: { fontFamily: 'PlusJakartaSans_600SemiBold' },
});
