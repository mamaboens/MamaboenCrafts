import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Chip } from './Chip';
import type { Variant } from '@/data/types';
import { space } from '@/theme/tokens';

type Props = {
  variants: Variant[];
  selected: string | null;
  onSelect: (label: string) => void;
};

/** Varian Mamaboen berupa nama warna, jadi memakai pill berteks (bukan lingkaran ukuran di DESIGN.md). */
export function VariantPicker({ variants, selected, onSelect }: Props) {
  return (
    <View style={styles.wrap}>
      <AppText variant="link" nativeID="label-varian">Pilih warna</AppText>
      <View role="radiogroup" aria-labelledby="label-varian" style={styles.row}>
        {variants.map((v) => (
          <Chip
            key={v.label}
            kind="option"
            label={v.label}
            selected={selected === v.label}
            disabled={v.stock === 0}
            hint={v.stock === 0 ? 'habis' : v.stock <= 2 ? `sisa ${v.stock}` : undefined}
            onPress={() => onSelect(v.label)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
