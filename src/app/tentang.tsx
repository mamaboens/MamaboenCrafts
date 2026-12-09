import { Linking, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { InstagramLogoIcon, PencilSimpleIcon, WhatsappLogoIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { brandLogoFull, storeImage } from '@/data/images';
import { useAuth } from '@/features/auth/AuthProvider';
import { useStoreProfile } from '@/features/catalog/api';
import { QueryError } from '@/features/catalog/QueryError';
import { StoryVideo } from '@/features/store/StoryVideo';
import { colors, radius, space } from '@/theme/tokens';

function waLink(num: string) {
  const digits = num.replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${digits}?text=${encodeURIComponent('Halo Mamaboen, saya mau tanya pesanan custom.')}`;
}

export default function AboutScreen() {
  const store = useStoreProfile();
  const { role } = useAuth();
  const s = store.data;

  return (
    <Screen label="Tentang Mamaboen Crafts">
      <PageHeader title="Tentang Mamaboen Crafts" right={role === 'owner' ? (
        <IconButton label="Ubah halaman Tentang" tone="outline" onPress={() => router.push('/kelola/tentang')}>
          <PencilSimpleIcon size={18} color={colors.ink} />
        </IconButton>
      ) : undefined} />
      <View style={styles.logoWrap}>
        <Image source={brandLogoFull} style={styles.logo} contentFit="contain" accessibilityLabel="Logo Mamaboen Crafts" />
      </View>
      <StoryVideo />

      {store.isPending ? (
        <View style={[styles.textSkeleton]} aria-busy aria-label="Memuat cerita toko" />
      ) : store.isError && !s ? (
        <QueryError title="Cerita toko belum termuat" error={store.error} onRetry={() => store.refetch()} />
      ) : s ? (
        <>
          <View style={{ gap: space.md }}>
            {s.headline ? <AppText variant="productTitle">{s.headline}</AppText> : null}
            {(s.story ?? '').split('\n\n').filter(Boolean).map((para, i) => (
              <AppText key={i} variant="body">{para}</AppText>
            ))}
          </View>

          {s.processSteps.length ? (
            <View style={{ gap: space.lg }}>
              <AppText variant="section" role="heading" aria-level={2}>Cara dibuat</AppText>
              {s.processSteps.map((step, i) => (
                <View key={step.title} style={styles.step}>
                  {storeImage(step.image) ? (
                    <Image source={storeImage(step.image)!} style={styles.stepImg} contentFit="cover" accessibilityLabel={step.title} />
                  ) : null}
                  <View style={styles.stepText}>
                    <AppText variant="meta" tone="goldDeep">Langkah {i + 1}</AppText>
                    <AppText variant="cardName">{step.title}</AppText>
                    <AppText variant="body" tone="mute">{step.body}</AppText>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View style={{ gap: space.md }}>
            <AppText variant="section" role="heading" aria-level={2}>Pesan dan kontak</AppText>
            {s.whatsapp || s.instagram ? (
              <>
                <AppText variant="body" tone="mute">Bisa dibuat sesuai pesanan: hubungi kami untuk warna atau model yang kamu mau.</AppText>
                {s.whatsapp ? (
                  <Button label={`Chat WhatsApp ${s.whatsapp}`} kind="secondary" full
                    icon={<WhatsappLogoIcon size={18} color={colors.ink} />}
                    onPress={() => Linking.openURL(waLink(s.whatsapp!))} />
                ) : null}
                {s.instagram ? (
                  <Button label={`Instagram @${s.instagram.replace(/^@/, '')}`} kind="secondary" full
                    icon={<InstagramLogoIcon size={18} color={colors.ink} />}
                    onPress={() => Linking.openURL(`https://instagram.com/${s.instagram!.replace(/^@/, '')}`)} />
                ) : null}
                {s.city ? <AppText variant="meta" tone="mute">Workshop di {s.city}</AppText> : null}
              </>
            ) : (
              <AppText variant="body" tone="mute">
                {role === 'owner'
                  ? 'Nomor WhatsApp dan Instagram toko belum diisi. Bagian ini muncul untuk pelanggan setelah diisi.'
                  : 'Kontak toko sedang disiapkan.'}
              </AppText>
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoWrap: { alignItems: 'center', paddingVertical: space.xs },
  logo: { width: 152, height: 169 },
  textSkeleton: { height: 160, borderRadius: radius.card, backgroundColor: '#F1EADB' },
  step: { backgroundColor: colors.paper, borderRadius: radius.card, overflow: 'hidden' },
  stepImg: { width: '100%', aspectRatio: 16 / 10, backgroundColor: colors.sand },
  stepText: { padding: space.lg, gap: space.xs },
});
