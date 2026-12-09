import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { MinusIcon, PlusIcon } from './icons';
import { colors, radius, space } from '@/theme/tokens';

type Props = {
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  /** Nama barang untuk label pembaca layar, misalnya "Gelang Daisy Putih". */
  itemName: string;
};

export function QuantityStepper({ value, min = 0, max, onChange, itemName }: Props) {
  return (
    <View style={styles.wrap} role="group" aria-label={`Jumlah ${itemName}`}>
      <View style={[value <= min && styles.dim]}>
        <IconButton label={`Kurangi ${itemName}`} size={40} tone="outline"
          onPress={() => value > min && onChange(value - 1)}>
          <MinusIcon size={16} color={colors.ink} />
        </IconButton>
      </View>
      <AppText variant="price" style={styles.value} aria-live="polite">{value}</AppText>
      <View style={[value >= max && styles.dim]}>
        <IconButton label={`Tambah ${itemName}`} size={40} tone="outline"
          onPress={() => value < max && onChange(value + 1)}>
          <PlusIcon size={16} color={colors.ink} />
        </IconButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm,
    backgroundColor: colors.paper, borderRadius: radius.pill, padding: space.xs,
  },
  value: { minWidth: 28, textAlign: 'center' },
  dim: { opacity: 0.4 },
});
