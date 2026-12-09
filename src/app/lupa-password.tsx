import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { TextField } from '@/components/TextField';
import { authMessage, useAuth } from '@/features/auth/AuthProvider';
import { isEmail } from '@/features/auth/fields';
import { space } from '@/theme/tokens';

export default function ForgotPasswordScreen() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setFormError(undefined);
    if (!isEmail(email)) { setError('Isi email yang valid, contoh nama@email.com.'); return; }
    setError(undefined);
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setFormError(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen label="Lupa password">
      <PageHeader title="Lupa password" fallback="/masuk" />
      {sent ? (
        <StateView kind="empty" title="Cek email kamu"
          message={`Kalau ${email.trim()} terdaftar, tautan untuk membuat password baru sudah dikirim. Tautan berlaku 1 jam.`}
          actionLabel="Kembali ke halaman masuk" onAction={() => router.replace('/masuk')} />
      ) : (
        <View style={{ gap: space.lg }}>
          <AppText variant="body" tone="mute">Masukkan email akunmu. Kami kirim tautan untuk membuat password baru.</AppText>
          <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" inputMode="email"
            autoCapitalize="none" autoComplete="email" error={error} placeholder="email@example.com" />
          {formError ? <AppText variant="body" tone="danger" role="alert">{formError}</AppText> : null}
          <Button label="Kirim tautan" onPress={submit} loading={busy} full />
        </View>
      )}
    </Screen>
  );
}
