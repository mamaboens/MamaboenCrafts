import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Simpan katalog terakhir 7 hari agar tetap bisa dibuka tanpa koneksi (PRD, kebutuhan non-fungsional).
      gcTime: 7 * 24 * 60 * 60_000,
      retry: 1,
    },
  },
});

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'mamaboen-cache' });
