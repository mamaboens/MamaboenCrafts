import { StyleSheet, View } from 'react-native';
import { Link, type Href } from 'expo-router';

import { AppText } from './AppText';
import { CaretRightIcon } from './icons';
import { Touchable } from './Touchable';
import { colors, space, touch } from '@/theme/tokens';

type Props = { title: string; linkLabel?: string; href?: Href };

/** Judul blok + tautan teks. Panah kecil dipakai karena tautan memang berpindah ke daftar lengkap. */
export function SectionHeader({ title, linkLabel, href }: Props) {
  return (
    <View style={styles.row}>
      <AppText variant="section">{title}</AppText>
      {linkLabel && href ? (
        <Link href={href} asChild>
          <Touchable role="link" aria-label={`${linkLabel}: ${title}`} style={styles.link}>
            <AppText variant="link" tone="goldDeep">{linkLabel}</AppText>
            <CaretRightIcon size={14} color={colors.goldDeep} aria-hidden />
          </Touchable>
        </Link>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  link: {
    minHeight: touch.min, flexDirection: 'row', alignItems: 'center', gap: 2,
    paddingLeft: space.sm, borderRadius: 8,
  },
});
