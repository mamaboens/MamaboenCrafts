import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { Touchable } from './Touchable';
import { colors, radius, space, touch } from '@/theme/tokens';

type Kind = 'primary' | 'secondary' | 'light';

type Props = {
  label: string;
  onPress: () => void;
  kind?: Kind;
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  compact?: boolean;
  focusColor?: string;
  accessibilityHint?: string;
  style?: ViewStyle;
};

const palette: Record<Kind, { bg: string; bgHover: string; fg: 'night' | 'ink'; border?: string }> = {
  // Satu aksi utama per layar (DESIGN.md: emas = aksi).
  primary: { bg: colors.gold, bgHover: '#CF9414', fg: 'night' },
  secondary: { bg: 'transparent', bgHover: '#F1EADB', fg: 'ink', border: colors.ink },
  light: { bg: colors.paper, bgHover: '#F6F1E6', fg: 'ink' },
};

export function Button({
  label, onPress, kind = 'primary', icon, disabled, loading, full, compact, focusColor, accessibilityHint, style,
}: Props) {
  const p = palette[kind];
  return (
    <Touchable
      role="button"
      aria-label={label}
      aria-busy={loading || undefined}
      accessibilityHint={accessibilityHint}
      disabled={disabled || loading}
      onPress={onPress}
      focusColor={focusColor}
      style={({ hovered }) => [
        styles.base,
        compact && styles.compact,
        full && styles.full,
        { backgroundColor: hovered ? p.bgHover : p.bg },
        p.border ? { borderWidth: 1, borderColor: p.border } : null,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={colors.night} size="small" /> : icon}
        <AppText variant="button" tone={p.fg} numberOfLines={1}>
          {loading ? 'Memproses…' : label}
        </AppText>
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: space.xxl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: touch.min, paddingHorizontal: space.lg },
  full: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
