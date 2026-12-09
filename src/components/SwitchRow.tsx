import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from './AppText';
import { Touchable } from './Touchable';
import { colors, radius, space } from '@/theme/tokens';

type Props = { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void };

/** Baris dengan saklar: seluruh baris bisa diketuk, status juga tertulis (Ya/Tidak) selain warna. */
export function SwitchRow({ label, hint, value, onChange }: Props) {
  return (
    <Touchable role="switch" aria-checked={value} aria-label={label} onPress={() => onChange(!value)}
      style={({ hovered }) => [styles.row, hovered && styles.hover]}>
      <View style={styles.text}>
        <AppText variant="body">{label}</AppText>
        {hint ? <AppText variant="meta" tone="mute">{hint}</AppText> : null}
      </View>
      <View style={styles.right} aria-hidden>
        <AppText variant="meta" tone="mute">{value ? 'Ya' : 'Tidak'}</AppText>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: colors.line, true: colors.gold }}
          thumbColor={colors.paper}
          // Web memakai activeThumbColor; tanpa ini tombol saklar berwarna bawaan (teal).
          {...({ activeThumbColor: colors.paper, activeTrackColor: colors.gold } as object)}
          // Saklar hanya penanda visual; baris di atas yang menerima fokus dan ketukan.
          focusable={false}
          importantForAccessibility="no"
          pointerEvents="none"
        />
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md,
    backgroundColor: colors.paper, borderRadius: radius.control, paddingHorizontal: space.lg, paddingVertical: space.sm,
  },
  hover: { backgroundColor: '#FFFDF8' },
  text: { flex: 1, gap: 2 },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
