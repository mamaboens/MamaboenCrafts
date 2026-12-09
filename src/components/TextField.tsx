import { useId, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from './AppText';
import { colors, font, radius, space } from '@/theme/tokens';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  help?: string;
};

/** Field form dengan label terlihat, pesan bantuan, dan pesan error yang menyebut cara memperbaiki. */
export function TextField({ label, error, help, ...input }: Props) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <AppText variant="link" nativeID={`${id}-label`}>{label}</AppText>
      <TextInput
        {...input}
        aria-labelledby={`${id}-label`}
        aria-invalid={!!error}
        aria-describedby={error || help ? `${id}-msg` : undefined}
        placeholderTextColor={colors.mute}
        onFocus={(e) => { setFocused(true); input.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); input.onBlur?.(e); }}
        style={[styles.input, focused && styles.focused, !!error && styles.invalid]}
      />
      {error || help ? (
        <AppText variant="meta" tone={error ? 'danger' : 'mute'} nativeID={`${id}-msg`} role={error ? 'alert' : undefined}>
          {error ?? help}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  input: {
    minHeight: 48, borderRadius: radius.control, backgroundColor: colors.paper, borderWidth: 1,
    borderColor: colors.field, paddingHorizontal: space.lg, fontFamily: font.regular, fontSize: 15, color: colors.ink,
  },
  focused: { borderColor: colors.ink, borderWidth: 2, outlineWidth: 0 },
  invalid: { borderColor: colors.danger },
});
