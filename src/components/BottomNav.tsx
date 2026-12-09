import { StyleSheet, View } from 'react-native';

import { Touchable } from './Touchable';
import { AppText } from './AppText';
import { colors, radius, space } from '@/theme/tokens';
import type { ReactElement } from 'react';

export type NavItem = { key: string; label: string; icon: (color: string) => ReactElement; badge?: number };

type Props = { items: NavItem[]; active: string; onSelect: (key: string) => void };

/**
 * Navigasi bawah melayang. Item aktif ditandai lingkaran emas DAN label nama yang muncul,
 * jadi tidak bergantung pada warna saja (antislop R-39).
 */
export function BottomNav({ items, active, onSelect }: Props) {
  return (
    <View role="tablist" aria-label="Navigasi utama" style={styles.bar}>
      {items.map((it) => {
        const on = it.key === active;
        return (
          <Touchable
            key={it.key}
            role="tab"
            aria-selected={on}
            aria-label={it.badge ? `${it.label}, ${it.badge} item` : it.label}
            onPress={() => onSelect(it.key)}
            focusColor={colors.ivory}
            style={({ hovered }) => [styles.item, on ? styles.itemOn : hovered && styles.itemHover]}
          >
            <View aria-hidden>{it.icon(on ? colors.night : colors.ivory)}</View>
            {on ? <AppText variant="meta" tone="night" style={styles.label} aria-hidden>{it.label}</AppText> : null}
            {it.badge ? (
              <View style={styles.badge} aria-hidden>
                <AppText variant="meta" tone="night" style={styles.badgeText}>{it.badge > 9 ? '9+' : it.badge}</AppText>
              </View>
            ) : null}
          </Touchable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignSelf: 'center', gap: space.xs, padding: space.sm,
    backgroundColor: colors.night, borderRadius: radius.pill,
  },
  item: {
    minWidth: 48, height: 48, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: space.xs, paddingHorizontal: space.md,
  },
  itemHover: { backgroundColor: 'rgba(255,255,255,0.10)' },
  itemOn: { backgroundColor: colors.gold, paddingHorizontal: space.lg },
  label: { fontFamily: 'PlusJakartaSans_600SemiBold' },
  badge: {
    position: 'absolute', top: 4, right: 4, minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.heart, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { fontSize: 10, lineHeight: 12, fontFamily: 'PlusJakartaSans_600SemiBold' },
});
