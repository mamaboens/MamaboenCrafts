import { StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { Touchable } from './Touchable';
import { colors, radius, space } from '@/theme/tokens';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** 'tab' untuk filter kategori (role tab), 'option' untuk pilihan varian (role radio). */
  kind?: 'tab' | 'option';
  disabled?: boolean;
  hint?: string;
};

export function Chip({ label, selected, onPress, kind = 'tab', disabled, hint }: Props) {
  return (
    <Touchable
      role={kind === 'tab' ? 'tab' : 'radio'}
      aria-selected={kind === 'tab' ? selected : undefined}
      aria-checked={kind === 'option' ? selected : undefined}
      aria-label={hint ? `${label}, ${hint}` : label}
      disabled={disabled}
      onPress={onPress}
      style={({ hovered }) => [
        styles.base,
        selected
          ? { backgroundColor: colors.gold, borderColor: colors.gold }
          : { backgroundColor: colors.paper, borderColor: hovered ? colors.mute : colors.line },
      ]}
    >
      <AppText variant="link" tone={selected ? 'night' : 'ink'} numberOfLines={1}
        style={[disabled && styles.struck, selected && styles.selectedText]}>
        {label}
      </AppText>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  // Terpilih ditandai juga dengan bobot huruf, bukan warna saja.
  selectedText: { fontFamily: 'PlusJakartaSans_600SemiBold' },
  struck: { textDecorationLine: 'line-through' },
});
