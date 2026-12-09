import { StateView } from '@/components/StateView';
import { describeError } from './api';

/** Error state standar untuk data dari server: penyebab + tombol coba lagi. */
export function QueryError({ error, onRetry, title = 'Katalog belum termuat' }: { error: unknown; onRetry: () => void; title?: string }) {
  return <StateView kind="error" title={title} message={describeError(error)} actionLabel="Coba lagi" onAction={onRetry} />;
}
