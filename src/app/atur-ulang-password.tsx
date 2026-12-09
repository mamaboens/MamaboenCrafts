import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { authMessage, useAuth } from '@/features/auth/AuthProvider';
import { PasswordField } from '@/features/auth/fields';
import { supabase } from '@/lib/supabase';
import { radius, space } from '@/theme/tokens';

function extractAuthParams(rawUrl: string) {
  const [beforeHash, hash = ''] = rawUrl.split('#');
  const query = beforeHash.split('?')[1] ?? '';
  const queryParams = new URLSearchParams(query);
  const hashParams = new URLSearchParams(hash);
  return {
    code: queryParams.get('code') ?? hashParams.get('code'),
    accessToken: hashParams.get('access_token') ?? queryParams.get('access_token'),
    refreshToken: hashParams.get('refresh_token') ?? queryParams.get('refresh_token'),
  };
}

/** Dibuka dari tautan email reset password. Mendukung alur PKCE (?code=) maupun token (#access_token=). */
export default function ResetPasswordScreen() {
  const { ready, session, updatePassword } = useAuth();
  const url = Linking.useURL();
  const [exchanging, setExchanging] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' || !url || !supabase) return;
    const { code, accessToken, refreshToken } = extractAuthParams(url);
    if (!code && !(accessToken && refreshToken)) return;
    let active = true;
    Promise.resolve()
      .then(async () => {
        if (active) setExchanging(true);
        if (code) await supabase!.auth.exchangeCodeForSession(code);
        else if (accessToken && refreshToken) await supabase!.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setExchanging(false);
      });
    return () => { active = false; };
  }, [url]);

  const submit = async () => {
    const e: typeof errors = {};
    if (password.length < 8) e.password = 'Password minimal 8 karakter.';
    if (confirm !== password) e.confirm = 'Ketik ulang password yang sama.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await updatePassword(password);
      setDone(true);
    } catch (err) {
      setErrors({ form: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen label="Buat password baru">
      <PageHeader title="Password baru" fallback="/masuk" />
      {done ? (
        <StateView kind="empty" title="Password sudah diganti" message="Kamu sudah masuk dengan password baru."
          actionLabel="Ke halaman akun" onAction={() => router.replace('/akun')} />
      ) : !ready || exchanging ? (
        <View aria-busy aria-label="Memeriksa tautan" style={{ height: 140, borderRadius: radius.card, backgroundColor: '#F1EADB' }} />
      ) : !session ? (
        <StateView kind="error" title="Tautan tidak berlaku"
          message="Tautan reset sudah kedaluwarsa atau sudah dipakai. Minta tautan baru."
          actionLabel="Minta tautan baru" onAction={() => router.replace('/lupa-password')} />
      ) : (
        <View style={{ gap: space.lg }}>
          <PasswordField label="Password baru" value={password} onChange={setPassword} error={errors.password}
            help="Minimal 8 karakter." autoComplete="new-password" />
          <PasswordField label="Ulangi password baru" value={confirm} onChange={setConfirm} error={errors.confirm}
            autoComplete="new-password" />
          {errors.form ? <AppText variant="body" tone="danger" role="alert">{errors.form}</AppText> : null}
          <Button label="Simpan password baru" onPress={submit} loading={busy} full />
        </View>
      )}
    </Screen>
  );
}
