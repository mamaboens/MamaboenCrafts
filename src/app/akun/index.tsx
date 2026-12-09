import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ArticleIcon, CaretRightIcon, HeartIcon, IdentificationCardIcon, MapPinIcon, ReceiptIcon, SignOutIcon, StorefrontIcon, TagIcon, TruckIcon } from '@/components/icons';
import { Screen } from '@/components/Screen';
import { Touchable } from '@/components/Touchable';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCart } from '@/features/cart/store';
import { TabNav } from '@/features/nav/TabNav';
import { colors, radius, space } from '@/theme/tokens';

function MenuRow({ label, hint, icon, href }: { label: string; hint?: string; icon: ReactNode; href: Href }) {
  return (
    <Touchable role="link" aria-label={hint ? `${label}, ${hint}` : label} onPress={() => router.push(href)}
      style={({ hovered }) => [styles.row, hovered && styles.hover]}>
      <View aria-hidden>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="body">{label}</AppText>
        {hint ? <AppText variant="meta" tone="mute">{hint}</AppText> : null}
      </View>
      <CaretRightIcon size={18} color={colors.mute} aria-hidden />
    </Touchable>
  );
}

export default function AccountScreen() {
  const { ready, session, profile, role, signOut } = useAuth();
  const likedCount = useCart((s) => s.liked.length);

  return (
    <Screen label="Akun" footer={<TabNav />}>
      <AppText variant="greeting" role="heading" aria-level={1}>Akun</AppText>

      {!ready ? (
        <View aria-busy aria-label="Memuat akun" style={styles.skeleton} />
      ) : !session ? (
        <View style={styles.card}>
          <AppText variant="cardName">Belum masuk</AppText>
          <AppText variant="body" tone="mute">
            Kamu tetap bisa melihat katalog dan mengisi keranjang. Masuk dibutuhkan saat checkout dan untuk menyimpan alamat.
          </AppText>
          <Button label="Masuk" onPress={() => router.push('/masuk')} full />
          <Button label="Daftar akun baru" kind="secondary" onPress={() => router.push('/daftar')} full />
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <AppText variant="cardName">{profile?.fullName || 'Tanpa nama'}</AppText>
            <AppText variant="meta" tone="mute">{session.user.email}</AppText>
            {role === 'owner' ? (
              <View style={styles.roleBadge}>
                <AppText variant="meta" tone="night" style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}>Pemilik toko</AppText>
              </View>
            ) : null}
          </View>
          <View style={{ gap: space.sm }}>
            <MenuRow label="Profil" hint="Nama dan nomor WhatsApp" href="/akun/profil"
              icon={<IdentificationCardIcon size={22} color={colors.ink} />} />
            {role !== 'owner' ? (
              <>
                <MenuRow label="Pesanan saya" hint="Status pembayaran, resi, dan riwayat" href={'/pesanan' as Href}
                  icon={<ReceiptIcon size={22} color={colors.ink} />} />
                <MenuRow label="Alamat pengiriman" hint="Dipakai saat checkout" href="/akun/alamat"
                  icon={<MapPinIcon size={22} color={colors.ink} />} />
              </>
            ) : null}
          </View>
          {role === 'owner' ? (
            <View style={{ gap: space.sm }}>
              <AppText variant="section" role="heading" aria-level={2}>Kelola toko</AppText>
              <MenuRow label="Tampilan toko (pelanggan)" hint="Lihat beranda seperti yang dilihat pelanggan" href="/"
                icon={<StorefrontIcon size={22} color={colors.ink} />} />
              <MenuRow label="Kategori" hint="Nama, foto sampul, dan urutan" href="/kelola/kategori"
                icon={<TagIcon size={22} color={colors.ink} />} />
              <MenuRow label="Tarif pengiriman" hint="Wilayah, kurir, dan ongkos kirim" href="/kelola/ongkir"
                icon={<TruckIcon size={22} color={colors.ink} />} />
              <MenuRow label="Halaman Tentang dan kontak" hint="Cerita, cara dibuat, kontak, rekening transfer" href="/kelola/tentang"
                icon={<ArticleIcon size={22} color={colors.ink} />} />
            </View>
          ) : null}
        </>
      )}

      {role !== 'owner' ? (
        <MenuRow label="Favorit" hint={likedCount ? `${likedCount} produk tersimpan` : 'Produk yang kamu simpan'} href="/favorit"
          icon={<HeartIcon size={22} color={colors.ink} />} />
      ) : null}

      <MenuRow label="Tentang Mamaboen Crafts" hint="Cerita toko dan cara dibuat" href="/tentang"
        icon={<StorefrontIcon size={22} color={colors.ink} />} />

      {session ? (
        <Button label="Keluar" kind="secondary" full icon={<SignOutIcon size={18} color={colors.ink} />}
          onPress={async () => { await signOut(); router.replace('/akun'); }} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  skeleton: { height: 140, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64,
    backgroundColor: colors.paper, borderRadius: radius.card, paddingHorizontal: space.lg,
  },
  hover: { backgroundColor: '#FFFDF8' },
  roleBadge: {
    alignSelf: 'flex-start', backgroundColor: colors.gold, borderRadius: radius.pill,
    paddingHorizontal: space.md, paddingVertical: 2, marginTop: space.xs,
  },
});
