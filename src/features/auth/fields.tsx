import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { EyeIcon, EyeSlashIcon } from '@/components/icons';
import { TextField } from '@/components/TextField';
import { Touchable } from '@/components/Touchable';
import { colors, space, touch } from '@/theme/tokens';

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  help?: string;
  autoComplete: 'current-password' | 'new-password';
};

export function PasswordField({ label, value, onChange, error, help, autoComplete }: Props) {
  const [shown, setShown] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <TextField label={label} value={value} onChangeText={onChange} secureTextEntry={!shown}
        autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete} error={error} help={help} />
      <Touchable role="button" aria-label={shown ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
        aria-pressed={shown} onPress={() => setShown((s) => !s)} style={styles.toggle}>
        {shown ? <EyeSlashIcon size={16} color={colors.goldDeep} /> : <EyeIcon size={16} color={colors.goldDeep} />}
        <AppText variant="link" tone="goldDeep">{shown ? 'Sembunyikan password' : 'Tampilkan password'}</AppText>
      </Touchable>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'flex-start', minHeight: touch.min, borderRadius: 8 },
});
