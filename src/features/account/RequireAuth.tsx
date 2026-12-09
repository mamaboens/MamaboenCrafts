import { useEffect, type ReactNode } from 'react';
import { router, usePathname, type Href } from 'expo-router';

import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { View } from 'react-native';
import { radius } from '@/theme/tokens';

/** Layar khusus pengguna login. Tamu diarahkan ke Masuk, lalu kembali ke layar ini. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { ready, session } = useAuth();
  const path = usePathname();
  useEffect(() => {
    if (ready && !session) router.replace({ pathname: '/masuk', params: { next: path } } as Href);
  }, [ready, session, path]);
  if (!ready || !session) {
    return (
      <Screen label="Memuat akun">
        <View aria-busy aria-label="Memuat akun" style={{ height: 120, borderRadius: radius.card, backgroundColor: '#F1EADB' }} />
      </Screen>
    );
  }
  return <>{children}</>;
}
