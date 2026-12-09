import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { ProductCard } from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/StateView';
import type { Product } from '@/data/types';
import { lineFor, useCart } from '@/features/cart/store';
import { useNewSlugs } from '@/features/showcase/api';
import { space } from '@/theme/tokens';

/** newSlugs: bawaan = deret Produk Baru di showcase bulan ini (satu-satunya sumber pita "Baru"). */
type Props = { products: Product[]; newSlugs?: string[] };

/** Grid 2 kolom (DESIGN.md: tidak pernah 3 kolom di ponsel). */
export function ProductGrid({ products, newSlugs: override }: Props) {
  const fromShowcase = useNewSlugs();
  const newSlugs = override ?? fromShowcase;
  const add = useCart((s) => s.add);
  const liked = useCart((s) => s.liked);
  const toggleLike = useCart((s) => s.toggleLike);
  const [status, setStatus] = useState('');

  const rows: Product[][] = [];
  for (let i = 0; i < products.length; i += 2) rows.push(products.slice(i, i + 2));

  return (
    <View style={styles.wrap}>
      {rows.map((row) => (
        <View key={row[0].slug} style={styles.row}>
          {row.map((p) => (
            <ProductCard
              key={p.slug}
              product={p}
              isNew={newSlugs.includes(p.slug)}
              liked={liked.includes(p.slug)}
              onToggleLike={() => toggleLike(p.slug)}
              onOpen={() => router.push({ pathname: '/produk/[slug]', params: { slug: p.slug } })}
              onQuickAdd={() => {
                const v = p.variants.find((x) => x.stock > 0);
                if (!v) return;
                const ok = add(lineFor(p, v));
                setStatus(ok
                  ? `${p.name} (${v.label}) masuk keranjang.`
                  : `Stok ${p.name} (${v.label}) tinggal ${v.stock}, semuanya sudah di keranjang.`);
              }}
            />
          ))}
          {row.length === 1 ? <View style={styles.spacer} /> : null}
        </View>
      ))}
      <AppText variant="meta" tone="success" aria-live="polite" style={!status && styles.hidden}>{status}</AppText>
    </View>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  const rows = Array.from({ length: Math.ceil(count / 2) });
  return (
    <View style={styles.wrap} aria-busy>
      {rows.map((_, i) => (
        <View key={i} style={styles.row}><ProductCardSkeleton /><ProductCardSkeleton /></View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  spacer: { flex: 1 },
  hidden: { height: 0, overflow: 'hidden' },
});
