import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { authMessage, useAuth } from '@/features/auth/AuthProvider';
import { isEmail, PasswordField } from '@/features/auth/fields';
import { space } from '@/theme/tokens';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async () => {
    const e: typeof errors = {};
    if (name.trim().length < 2) e.name = 'Isi nama lengkap, minimal 2 huruf.';
    if (!isEmail(email)) e.email = 'Isi email yang valid, contoh nama@email.com.';
    if (password.length < 8) e.password = 'Password minimal 8 karakter.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const { needsConfirmation } = await signUp({ email, password, fullName: name });
      if (needsConfirmation) setSentTo(email.trim());
      else router.replace((next as Href) || '/akun');
    } catch (err) {
      setErrors({ form: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <Screen label="Cek email">
        <PageHeader title="Daftar" fallback="/akun" />
        <StateView kind="empty" title="Cek email kamu"
          message={`Tautan konfirmasi sudah dikirim ke ${sentTo}. Buka tautannya, lalu masuk dengan email dan password tadi.`}
          actionLabel="Ke halaman masuk" onAction={() => router.replace('/masuk')} />
      </Screen>
    );
  }

  return (
    <Screen label="Daftar">
      <PageHeader title="Daftar akun" fallback="/akun" />
      <View style={{ gap: space.lg }}>
        <TextField label="Nama lengkap" value={name} onChangeText={setName} autoComplete="name" error={errors.name} placeholder="Nama kamu" />
        <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" inputMode="email"
          autoCapitalize="none" autoComplete="email" error={errors.email} placeholder="email@example.com" />
        <PasswordField label="Password" value={password} onChange={setPassword} error={errors.password}
          help="Minimal 8 karakter." autoComplete="new-password" />
        {errors.form ? <AppText variant="body" tone="danger" role="alert">{errors.form}</AppText> : null}
        <Button label="Buat akun" onPress={submit} loading={busy} full />
      </View>
      <View style={{ alignItems: 'center' }}>
        <TextLink href={{ pathname: '/masuk', params: next ? { next } : {} }} label="Sudah punya akun? Masuk" />
      </View>
    </Screen>
  );
}
