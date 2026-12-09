import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { TextField } from '@/components/TextField';
import { RequireAuth } from '@/features/account/RequireAuth';
import { authMessage, useAuth } from '@/features/auth/AuthProvider';
import { isPhone } from '@/lib/format';
import { radius, space } from '@/theme/tokens';

function ProfileEditor({ email, initialName, initialWa }: { email: string; initialName: string; initialWa: string }) {
  const { updateProfile } = useAuth();
  const [name, setName] = useState(initialName);
  const [wa, setWa] = useState(initialWa);
  const [errors, setErrors] = useState<{ name?: string; wa?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const submit = async () => {
    const e: typeof errors = {};
    if (name.trim().length < 2) e.name = 'Isi nama lengkap, minimal 2 huruf.';
    if (wa.trim() && !isPhone(wa)) e.wa = 'Nomor diawali 08 atau +628, 10 sampai 14 angka.';
    setErrors(e);
    setSaved(false);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await updateProfile({ fullName: name, whatsapp: wa });
      setSaved(true);
    } catch (err) {
      setErrors({ form: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen label="Profil">
      <PageHeader title="Profil" fallback="/akun" />
      <View style={{ gap: space.lg }}>
        <TextField label="Email" value={email} editable={false} help="Email dipakai untuk masuk dan tidak bisa diubah di sini." />
        <TextField label="Nama lengkap" value={name} onChangeText={setName} autoComplete="name" error={errors.name} />
        <TextField label="Nomor WhatsApp" value={wa} onChangeText={setWa} keyboardType="phone-pad" inputMode="tel"
          autoComplete="tel" placeholder="08xxxxxxxxxx" error={errors.wa} help="Dipakai toko untuk mengabari pesananmu. Boleh dikosongkan." />
        {errors.form ? <AppText variant="body" tone="danger" role="alert">{errors.form}</AppText> : null}
        {saved ? <AppText variant="body" tone="success" aria-live="polite">Profil tersimpan.</AppText> : null}
        <Button label="Simpan profil" onPress={submit} loading={busy} full />
      </View>
    </Screen>
  );
}

function ProfileForm() {
  const { profile, profileStatus, session, reloadProfile } = useAuth();
  if (profileStatus === 'loading' || profileStatus === 'idle') {
    return (
      <Screen label="Profil">
        <PageHeader title="Profil" fallback="/akun" />
        <View aria-busy aria-label="Memuat profil" style={{ height: 220, borderRadius: radius.card, backgroundColor: '#F1EADB' }} />
      </Screen>
    );
  }
  if (profileStatus === 'error') {
    return (
      <Screen label="Profil">
        <PageHeader title="Profil" fallback="/akun" />
        <StateView kind="error" title="Profil belum termuat"
          message="Koneksi terputus saat mengambil data profil. Periksa internet, lalu coba lagi."
          actionLabel="Coba lagi" onAction={() => { reloadProfile(); }} />
      </Screen>
    );
  }
  return (
    <ProfileEditor
      key={profile?.id ?? session?.user.id ?? 'profile'}
      email={session?.user.email ?? ''}
      initialName={profile?.fullName ?? ''}
      initialWa={profile?.whatsapp ?? ''}
    />
  );
}

export default function ProfileScreen() {
  return <RequireAuth><ProfileForm /></RequireAuth>;
}
