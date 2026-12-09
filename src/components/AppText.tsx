import { Text, type TextProps } from 'react-native';

import { colors, type as typeScale } from '@/theme/tokens';

type Variant = keyof typeof typeScale;
type Tone = 'ink' | 'mute' | 'goldDeep' | 'ivory' | 'night' | 'danger' | 'success' | 'paper';

export type AppTextProps = TextProps & {
  variant?: Variant;
  tone?: Tone;
  center?: boolean;
};

const roleFor: Partial<Record<Variant, TextProps['role']>> = {
  hero: 'heading',
  productTitle: 'heading',
  section: 'heading',
  screenTitle: 'heading',
  greeting: 'heading',
};

/** Satu-satunya komponen teks: menjaga satu keluarga font dan skala dari DESIGN.md. */
export function AppText({ variant = 'body', tone = 'ink', center, style, ...rest }: AppTextProps) {
  return (
    <Text
      role={roleFor[variant]}
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[typeScale[variant], { color: colors[tone] }, center && { textAlign: 'center' }, style]}
    />
  );
}
