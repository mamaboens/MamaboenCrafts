import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { CaretLeftIcon } from './icons';
import { colors, space } from '@/theme/tokens';

type Props = { title: string; fallback?: Href; right?: ReactNode };

/** Kepala layar turunan: tombol kembali + judul (h1) di tengah. */
export function PageHeader({ title, fallback = '/', right }: Props) {
  return (
    <View style={styles.row}>
      <IconButton label="Kembali" onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}>
        <CaretLeftIcon size={20} color={colors.ink} />
      </IconButton>
      <AppText variant="screenTitle" role="heading" aria-level={1} numberOfLines={1} style={styles.title}>{title}</AppText>
      <View style={styles.side}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: { flex: 1, textAlign: 'center' },
  side: { width: 44, alignItems: 'flex-end' },
});
