import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Button } from './Button';
import { ArrowClockwiseIcon, PackageIcon, WarningCircleIcon } from './icons';
import { colors, radius, space } from '@/theme/tokens';

type Props = {
  kind: 'empty' | 'error';
  title: string;
  /** Kalimat yang menyebut penyebab dan langkah berikutnya. */
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
};

/** Empty dan error state: selalu menyebut penyebab dan satu aksi yang memperbaiki (antislop R-27). */
export function StateView({ kind, title, message, actionLabel, onAction, icon }: Props) {
  return (
    <View style={styles.box} role={kind === 'error' ? 'alert' : undefined}>
      <View aria-hidden>
        {icon ?? (kind === 'error'
          ? <WarningCircleIcon size={28} color={colors.danger} />
          : <PackageIcon size={28} color={colors.goldDeep} />)}
      </View>
      <AppText variant="cardName" center>{title}</AppText>
      <AppText variant="body" tone="mute" center>{message}</AppText>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} kind="secondary" compact
          icon={kind === 'error' ? <ArrowClockwiseIcon size={16} color={colors.ink} /> : undefined}
          style={styles.action} />
      ) : null}
    </View>
  );
}

/** Kerangka card produk saat memuat: bentuknya sama dengan ProductCard agar tidak ada lompatan layout. */
export function ProductCardSkeleton() {
  return (
    <View style={styles.skeleton} aria-label="Memuat produk" role="progressbar">
      <View style={styles.skPhoto} />
      <View style={[styles.skLine, { width: '70%' }]} />
      <View style={[styles.skLine, { width: '45%' }]} />
      <View style={[styles.skLine, { width: '55%', marginBottom: space.md }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.xl,
    backgroundColor: colors.paper, borderRadius: radius.card,
  },
  action: { marginTop: space.sm },
  skeleton: { flex: 1, backgroundColor: colors.paper, borderRadius: radius.card, padding: space.sm, gap: space.sm },
  skPhoto: { aspectRatio: 1, borderRadius: radius.photo, backgroundColor: colors.sand },
  skLine: { height: 12, borderRadius: 6, backgroundColor: '#F1EADB', marginLeft: space.xs },
});
