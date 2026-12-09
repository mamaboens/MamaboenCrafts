import type { ReactNode } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { RequireAuth } from '@/features/account/RequireAuth';
import { useAuth } from '@/features/auth/AuthProvider';
import { radius } from '@/theme/tokens';

function OwnerOnly({ children }: { children: ReactNode }) {
  const { role, profileStatus, reloadProfile } = useAuth();
  if (profileStatus === 'loading' || profileStatus === 'idle') {
    return (
      <Screen label="Memuat akun">
        <PageHeader title="Memuat" fallback="/akun" />
        <View aria-busy aria-label="Memuat akun" style={{ height: 120, borderRadius: radius.card, backgroundColor: '#F1EADB' }} />
      </Screen>
    );
  }
  if (profileStatus === 'error') {
    return (
      <Screen label="Akun gagal dimuat">
        <PageHeader title="Panel pemilik" fallback="/akun" />
        <StateView kind="error" title="Data akun belum termuat"
          message="Koneksi terputus saat memeriksa peran akun. Periksa internet, lalu coba lagi."
          actionLabel="Coba lagi" onAction={() => { reloadProfile(); }} />
      </Screen>
    );
  }
  if (role !== 'owner') {
    return (
      <Screen label="Khusus pemilik toko">
        <PageHeader title="Khusus pemilik toko" />
        <StateView kind="empty" title="Halaman ini untuk pemilik toko"
          message="Akun kamu adalah akun pelanggan. Kalau kamu pemilik Mamaboen, minta admin menaikkan akunmu menjadi pemilik."
          actionLabel="Kembali ke beranda" onAction={() => router.replace('/')} />
      </Screen>
    );
  }
  return <>{children}</>;
}

/** Layar panel pemilik: harus login dan ber-role owner. Server tetap menolak lewat RLS bila dilewati. */
export function RequireOwner({ children }: { children: ReactNode }) {
  return <RequireAuth><OwnerOnly>{children}</OwnerOnly></RequireAuth>;
}
