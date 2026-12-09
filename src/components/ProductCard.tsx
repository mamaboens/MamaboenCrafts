import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { HandbagSimpleIcon, HeartIcon } from './icons';
import { Touchable } from './Touchable';
import type { Product } from '@/data/types';
import { formatRupiah } from '@/lib/format';
import { colors, radius, shadow, space } from '@/theme/tokens';

type Props = {
  product: Product;
  onOpen: () => void;
  onQuickAdd: () => void;
  liked: boolean;
  onToggleLike: () => void;
  /** Tampilkan pita "Baru" hanya untuk produk yang ada di showcase Produk Baru bulan ini. */
  isNew?: boolean;
};

export function ProductCard({ product, onOpen, onQuickAdd, liked, onToggleLike, isNew }: Props) {
  const inStock = product.variants.some((v) => v.stock > 0);
  const prices = product.variants.map((v) => v.price);
  const min = Math.min(...prices);
  const ranged = min !== Math.max(...prices);
  const price = formatRupiah(min);
  const priceLabel = ranged ? `mulai ${price}` : price;

  return (
    <View style={styles.card}>
      <Touchable
        role="link"
        aria-label={`${product.name}, ${priceLabel}${inStock ? '' : ', habis'}`}
        onPress={onOpen}
        style={({ hovered }) => [styles.body, hovered && styles.hover]}
      >
        <View style={styles.photoWrap}>
          <Image
            source={product.cardImage}
            style={styles.photo}
            contentFit="cover"
            accessibilityLabel={`Foto ${product.name}`}
            transition={0}
          />
          {isNew ? (
            <View style={styles.ribbon}>
              <AppText variant="meta" tone="night" style={styles.ribbonText}>Baru</AppText>
            </View>
          ) : null}
          {!inStock ? (
            <View style={styles.soldOut}>
              <AppText variant="meta" tone="ink">Habis</AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.text}>
          <AppText variant="cardName" numberOfLines={2} style={styles.name}>{product.name}</AppText>
          <AppText variant="meta" tone="mute" numberOfLines={1}>{product.variants.length} pilihan warna</AppText>
        </View>
      </Touchable>

      <View style={styles.likeSlot}>
        <IconButton label={liked ? `Hapus ${product.name} dari favorit` : `Simpan ${product.name} ke favorit`}
          onPress={onToggleLike} pressed={liked} size={36} elevated>
          <HeartIcon size={18} weight={liked ? 'fill' : 'regular'} color={liked ? colors.heart : colors.ink} />
        </IconButton>
      </View>

      <View style={styles.priceRow}>
        <View style={styles.priceCol}>
          {ranged ? <AppText variant="meta" tone="mute">Mulai</AppText> : null}
          <AppText variant="price" tone="goldDeep" numberOfLines={1} style={styles.price}>{price}</AppText>
        </View>
        {inStock ? (
          <IconButton label={`Tambah ${product.name} ke keranjang`} onPress={onQuickAdd} tone="outline" size={40}>
            <HandbagSimpleIcon size={18} color={colors.ink} />
          </IconButton>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, borderRadius: radius.card, flex: 1, ...shadow.card },
  body: { borderRadius: radius.card, padding: space.sm, paddingBottom: 0 },
  hover: { backgroundColor: '#FFFDF8' },
  photoWrap: { aspectRatio: 1, borderRadius: radius.photo, overflow: 'hidden', backgroundColor: colors.sand },
  photo: { width: '100%', height: '100%' },
  ribbon: {
    position: 'absolute', top: 0, left: space.md, backgroundColor: colors.gold,
    paddingHorizontal: space.sm, paddingTop: space.sm, paddingBottom: space.xs,
    borderBottomLeftRadius: 6, borderBottomRightRadius: 6,
  },
  ribbonText: { fontFamily: 'PlusJakartaSans_600SemiBold' },
  soldOut: {
    position: 'absolute', bottom: space.sm, left: space.sm, backgroundColor: colors.paper,
    borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 2,
  },
  text: { paddingHorizontal: space.xs, paddingTop: space.md, gap: 2 },
  likeSlot: { position: 'absolute', top: space.md + 4, right: space.md + 4 },
  priceRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingLeft: space.md, paddingRight: space.sm, paddingVertical: space.sm, gap: space.xs,
  },
  priceCol: { flexShrink: 1 },
  price: { fontSize: 16 },
  name: { minHeight: 40 },
});
