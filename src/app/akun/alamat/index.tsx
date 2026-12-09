import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PlusIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { useAddresses, useDeleteAddress } from '@/features/account/addresses';
import { RequireAuth } from '@/features/account/RequireAuth';
import { QueryError } from '@/features/catalog/QueryError';
import { colors, radius, space } from '@/theme/tokens';

function AddressList() {
  const list = useAddresses();
  const del = useDeleteAddress();
  const [confirming, setConfirming] = useState<string | null>(null);

  return (
    <Screen label="Alamat pengiriman">
      <PageHeader title="Alamat pengiriman" fallback="/akun" />

      {list.isPending ? (
        <View aria-busy aria-label="Memuat alamat" style={styles.skeleton} />
      ) : list.isError ? (
        <QueryError title="Alamat belum termuat" error={list.error} onRetry={() => list.refetch()} />
      ) : list.data.length === 0 ? (
        <StateView kind="empty" title="Belum ada alamat"
          message="Tambahkan alamat pengiriman supaya checkout lebih cepat."
          actionLabel="Tambah alamat" onAction={() => router.push({ pathname: '/akun/alamat/[id]', params: { id: 'baru' } })} />
      ) : (
        <View style={{ gap: space.md }}>
          {list.data.map((a) => (
            <View key={a.id} style={styles.card}>
              <View style={styles.head}>
                <AppText variant="cardName" style={{ flex: 1 }}>{a.recipient}</AppText>
                {a.is_default ? (
                  <View style={styles.badge}><AppText variant="meta" tone="night">Utama</AppText></View>
                ) : null}
              </View>
              <AppText variant="body" tone="mute">{a.phone}</AppText>
              <AppText variant="body">{a.street}, {a.city} {a.postal_code}</AppText>
              {confirming === a.id ? (
                <View style={{ gap: space.sm }} role="alert">
                  <AppText variant="body">Hapus alamat ini? Tindakan ini tidak bisa dibatalkan.</AppText>
                  <View style={styles.actions}>
                    <Button label="Ya, hapus" kind="secondary" compact loading={del.isPending}
                      onPress={() => del.mutate(a.id, { onSettled: () => setConfirming(null) })} />
                    <Button label="Batal" kind="light" compact onPress={() => setConfirming(null)} />
                  </View>
                </View>
              ) : (
                <View style={styles.actions}>
                  <Button label="Ubah" kind="secondary" compact
                    onPress={() => router.push({ pathname: '/akun/alamat/[id]', params: { id: a.id } })} />
                  <Button label="Hapus" kind="light" compact onPress={() => setConfirming(a.id)} />
                </View>
              )}
            </View>
          ))}
          {del.isError ? <AppText variant="body" tone="danger" role="alert">Alamat gagal dihapus. Coba lagi.</AppText> : null}
          <Button label="Tambah alamat" kind="secondary" full icon={<PlusIcon size={18} color={colors.ink} />}
            onPress={() => router.push({ pathname: '/akun/alamat/[id]', params: { id: 'baru' } })} />
        </View>
      )}
    </Screen>
  );
}

export default function AddressesScreen() {
  return <RequireAuth><AddressList /></RequireAuth>;
}

const styles = StyleSheet.create({
  skeleton: { height: 140, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.xs },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  badge: { backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 2 },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
});
