import { router } from 'expo-router';

import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';

export default function NotFoundScreen() {
  return (
    <Screen label="Halaman tidak ditemukan">
      <PageHeader title="Halaman tidak ditemukan" fallback="/" />
      <StateView
        kind="empty"
        title="Halaman tidak tersedia"
        message="Tautan yang kamu buka mungkin sudah berubah atau tidak ada di toko ini."
        actionLabel="Kembali ke beranda"
        onAction={() => router.replace('/')}
      />
    </Screen>
  );
}
