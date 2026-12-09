import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { AppText } from './AppText';
import type { ImageSrc } from '@/data/types';
import { Button } from './Button';
import { colors, radius, space } from '@/theme/tokens';

type Props = {
  title: string;
  subtitle?: string;
  image: ImageSrc;
  imageAlt: string;
  ctaLabel: string;
  onPress: () => void;
};

/**
 * Banner koleksi hijau hutan: satu-satunya blok gelap di beranda (DESIGN.md: forest = momen).
 * Tanpa overline UPPERCASE: dibuang atas keputusan pemilik (antislop R-06/R-37, 9 Des 2026).
 */
export function CollectionBanner({ title, subtitle, image, imageAlt, ctaLabel, onPress }: Props) {
  return (
    <View style={styles.banner}>
      <View style={styles.copy}>
        <AppText variant="section" tone="ivory" style={styles.title}>{title}</AppText>
        {subtitle ? <AppText variant="meta" tone="ivory" style={styles.sub}>{subtitle}</AppText> : null}
        <Button label={ctaLabel} onPress={onPress} compact focusColor={colors.ivory} style={styles.cta} />
      </View>
      <Image source={image} style={styles.photo} contentFit="cover" accessibilityLabel={imageAlt} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.forest, borderRadius: radius.banner, flexDirection: 'row',
    overflow: 'hidden', minHeight: 176,
  },
  copy: { flex: 1, padding: space.xl, justifyContent: 'center', gap: space.sm },
  title: { fontFamily: 'PlusJakartaSans_400Regular', fontSize: 24, lineHeight: 30 },
  sub: { opacity: 0.85 },
  cta: { alignSelf: 'flex-start', marginTop: space.sm },
  photo: { width: '40%', minWidth: 120 },
});
