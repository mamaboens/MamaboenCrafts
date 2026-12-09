import { ScrollView, StyleSheet } from 'react-native';

import { Chip } from '@/components/Chip';
import type { Category } from '@/data/types';
import { space } from '@/theme/tokens';

type Props = { categories: Category[]; value: string; onChange: (slug: string) => void };

/** Chip kategori yang bisa digeser; terpotong di tepi kanan sebagai tanda bisa digeser. */
export function CategoryFilter({ categories, value, onChange }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} role="tablist" aria-label="Kategori"
      contentContainerStyle={styles.row} style={styles.bleed}>
      <Chip label="Semua" selected={value === 'semua'} onPress={() => onChange('semua')} />
      {categories.map((c) => (
        <Chip key={c.slug} label={c.name} selected={value === c.slug} onPress={() => onChange(c.slug)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.screen },
  row: { gap: space.sm, paddingHorizontal: space.screen },
});
