import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  footer?: ReactNode;
  label?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
};

/**
 * Kerangka layar: latar krem, padding 20, lebar maksimum 480 di web agar tampilan
 * tetap seperti ponsel di layar lebar. footer menempel di bawah (bar beli, navigasi).
 */
export function Screen({ children, footer, label, refreshing = false, onRefresh }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        role="main"
        aria-label={label}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.goldDeep} colors={[colors.goldDeep]} />
        ) : undefined}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + (footer ? 120 : space.section) },
        ]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={styles.column}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  content: { paddingHorizontal: space.screen, alignItems: 'center' },
  column: { width: '100%', maxWidth: 480, gap: space.section },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.screen,
    paddingTop: space.md, alignItems: 'center', backgroundColor: 'rgba(250,246,238,0.96)',
  },
});
