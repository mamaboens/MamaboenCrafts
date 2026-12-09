import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Touchable } from './Touchable';
import { colors, shadow, touch } from '@/theme/tokens';

type Props = {
  /** Nama yang dibacakan pembaca layar; wajib karena tombol hanya berisi ikon. */
  label: string;
  onPress: () => void;
  children: ReactNode;
  size?: number;
  tone?: 'paper' | 'outline' | 'gold';
  elevated?: boolean;
  pressed?: boolean;
  badge?: number;
};

export function IconButton({ label, onPress, children, size = touch.min, tone = 'paper', elevated, pressed, badge }: Props) {
  return (
    <Touchable
      role="button"
      aria-label={badge ? `${label}, ${badge} item` : label}
      aria-pressed={pressed}
      onPress={onPress}
      hitSlop={size < touch.min ? (touch.min - size) / 2 : undefined}
      style={({ hovered }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        tone === 'paper' && { backgroundColor: hovered ? '#F6F1E6' : colors.paper },
        tone === 'outline' && { borderWidth: 1, borderColor: hovered ? colors.mute : colors.line, backgroundColor: colors.paper },
        tone === 'gold' && { backgroundColor: hovered ? '#CF9414' : colors.gold },
        elevated && shadow.card,
      ]}
    >
      <View aria-hidden importantForAccessibility="no-hide-descendants">{children}</View>
      {badge ? (
        <View style={styles.badge} aria-hidden>
          <AppText variant="meta" tone="night" style={styles.badgeText}>{badge > 9 ? '9+' : badge}</AppText>
        </View>
      ) : null}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.heart, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { fontSize: 10, lineHeight: 12 },
});
