import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { brandLogoFull } from '@/data/images';
import { authMessage, useAuth } from '@/features/auth/AuthProvider';
import { isEmail, PasswordField } from '@/features/auth/fields';
import { space } from '@/theme/tokens';

export default function SignInScreen() {
  const { signIn } = useAuth();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e: typeof errors = {};
    if (!isEmail(email)) e.email = 'Isi email yang valid, contoh nama@email.com.';
    if (!password) e.password = 'Isi password.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await signIn(email, password);
      router.replace((next as Href) || '/akun');
    } catch (err) {
      setErrors({ form: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen label="Masuk">
      <PageHeader title="Masuk" fallback="/akun" />
      <View style={styles.logoWrap}>
        <Image source={brandLogoFull} style={styles.logo} contentFit="contain" accessibilityLabel="Logo Mamaboen Crafts" />
      </View>
      <AppText variant="body" tone="mute">Masuk untuk menyimpan alamat dan melihat pesananmu.</AppText>
      <View style={{ gap: space.lg }}>
        <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" inputMode="email"
          autoCapitalize="none" autoComplete="email" error={errors.email} placeholder="email@example.com" />
        <PasswordField label="Password" value={password} onChange={setPassword} error={errors.password} autoComplete="current-password" />
        {errors.form ? <AppText variant="body" tone="danger" role="alert">{errors.form}</AppText> : null}
        <Button label="Masuk" onPress={submit} loading={busy} full />
      </View>
      <View style={{ gap: space.md, alignItems: 'center' }}>
        <TextLink href="/lupa-password" label="Lupa password?" />
        <TextLink href={{ pathname: '/daftar', params: next ? { next } : {} }} label="Belum punya akun? Daftar" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: 'center', paddingVertical: space.xs },
  logo: { width: 128, height: 142 },
});
