import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { MagnifyingGlassIcon } from './icons';
import { colors, font, radius, space } from '@/theme/tokens';

type Props = { value: string; onChange: (v: string) => void; label: string; placeholder: string };

/**
 * Kolom cari berbentuk pill (DESIGN.md). Cincin fokus 2px dipasang di wadah pill,
 * bukan outline bawaan browser yang tipis dan terpotong sudut membulat.
 */
export function SearchField({ value, onChange, label, placeholder }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, focused && styles.focused]}>
      <MagnifyingGlassIcon size={20} color={colors.mute} aria-hidden />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.mute}
        aria-label={label}
        inputMode="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.field,
    flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.lg,
  },
  focused: { borderColor: colors.ink, borderWidth: 2, paddingLeft: space.lg - 1 },
  input: {
    flex: 1, minHeight: 44, fontFamily: font.regular, fontSize: 15, color: colors.ink, paddingRight: space.lg,
    outlineWidth: 0,
  } as object,
});
