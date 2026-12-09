import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Button } from './Button';
import { HandbagSimpleIcon } from './icons';
import { formatRupiah } from '@/lib/format';
import { colors, radius, space } from '@/theme/tokens';

type Props = {
  price: number | null;
  disabled: boolean;
  disabledReason?: string;
  onAdd: () => void;
};

/** Bar beli di bawah layar detail: pill harga + satu tombol emas (DESIGN.md bagian 4). */
export function BuyBar({ price, disabled, disabledReason, onAdd }: Props) {
  return (
    <View style={styles.bar}>
      <View style={styles.pricePill}>
        <AppText variant="priceDisplay" style={styles.price} numberOfLines={1}>
          {price != null ? formatRupiah(price) : 'Pilih warna'}
        </AppText>
      </View>
      <Button
        label="Tambah ke Keranjang"
        onPress={onAdd}
        disabled={disabled}
        accessibilityHint={disabled ? disabledReason : undefined}
        icon={<HandbagSimpleIcon size={18} color={colors.night} />}
        style={styles.cta}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  pricePill: {
    backgroundColor: colors.paper, borderRadius: radius.pill, minHeight: 52,
    paddingHorizontal: space.lg, justifyContent: 'center', flexShrink: 1,
  },
  price: { fontSize: 20, lineHeight: 26 },
  cta: { flex: 1, paddingHorizontal: space.md },
});
