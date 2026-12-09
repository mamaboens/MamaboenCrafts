import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';

import { AppText } from '@/components/AppText';
import { BottomNav } from '@/components/BottomNav';
import { BuyBar } from '@/components/BuyBar';
import { Button } from '@/components/Button';
import { CollectionBanner } from '@/components/CollectionBanner';
import { HandbagSimpleIcon, HouseIcon, SquaresFourIcon, UserIcon, WhatsappLogoIcon } from '@/components/icons';
import { OrderStepper, StatTile, StockBar } from '@/components/Meters';
import { ProductCard } from '@/components/ProductCard';
import { QuantityStepper } from '@/components/QuantityStepper';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { ProductCardSkeleton, StateView } from '@/components/StateView';
import { TextField } from '@/components/TextField';
import { VariantPicker } from '@/components/VariantPicker';
import { activeProducts, categories, firstAvailable, hiddenCount } from '@/data/catalog';
import { brandLogoMark } from '@/data/images';
import { cartCount, lineFor, useCart } from '@/features/cart/store';
import { CategoryFilter } from '@/features/catalog/CategoryFilter';
import { FilteredProducts } from '@/features/catalog/FilteredProducts';
import { colors, radius, space } from '@/theme/tokens';

const flowerBracelets = activeProducts.filter((p) => p.category === 'gelang-bunga-manik');
const crystal = activeProducts.find((p) => p.slug === 'gelang-kristal-mutiara-air-tawar')!;
const allVariants = activeProducts.flatMap((p) => p.variants.map((v) => ({ ...v, product: p.name })));
const totalStock = allVariants.reduce((n, v) => n + v.stock, 0);
const lowStock = allVariants.filter((v) => v.stock <= 2).slice(0, 3);

const swatches = [
  { name: 'Krem', hex: colors.cream, use: 'Latar layar belanja', dark: false },
  { name: 'Hijau hutan', hex: colors.forest, use: 'Momen: banner, splash, pesanan berhasil', dark: true },
  { name: 'Emas', hex: colors.gold, use: 'Satu aksi utama per layar', dark: false },
  { name: 'Emas tua', hex: colors.goldDeep, use: 'Teks harga dan tautan', dark: true },
];

export default function GalleryScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  return <GalleryContent />;
}

function GalleryContent() {
  const inCart = useCart((s) => cartCount(s.lines));
  const add = useCart((s) => s.add);
  const liked = useCart((s) => s.liked);
  const toggleLike = useCart((s) => s.toggleLike);

  const [category, setCategory] = useState('semua');
  const [variant, setVariant] = useState<string | null>(null);
  const [buyStatus, setBuyStatus] = useState('');
  const [nav, setNav] = useState('beranda');
  const [stocks, setStocks] = useState(lowStock.map((v) => v.stock));
  const [loadState, setLoadState] = useState<'error' | 'loading' | 'done'>('error');
  const [wa, setWa] = useState('');
  const [waError, setWaError] = useState<string | undefined>();
  const [waOk, setWaOk] = useState(false);
  const [saving, setSaving] = useState(false);

  const chosen = crystal.variants.find((v) => v.label === variant) ?? null;
  const sample = flowerBracelets[0];

  const checkWa = () => {
    const digits = wa.replace(/[\s-]/g, '');
    if (!/^(\+62|62|0)8\d{7,11}$/.test(digits)) {
      setWaOk(false);
      setWaError('Nomor harus diawali 08 atau +628, dengan 10 sampai 14 angka. Contoh format: 0812xxxxxxxx.');
    } else {
      setWaError(undefined);
      setWaOk(true);
    }
  };

  return (
    <Screen label="Galeri komponen Mamaboen Crafts">
      {/* Kepala halaman dengan logo resmi Mamaboen Crafts. */}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Image source={brandLogoMark} style={{ width: 44, height: 44 }} contentFit="contain" accessibilityLabel="" aria-hidden />
          <AppText variant="hero" role="heading" aria-level={1}>Mamaboen Crafts</AppText>
        </View>
        <AppText variant="body" tone="mute">
          Galeri komponen (referensi desain, data lokal). Semua komponen di bawah memakai 10 foto produk nyata dan harga serta stok
          dari sheet pemilik. Halaman ini untuk review tampilan, belum aplikasi jadi.
        </AppText>
        {hiddenCount ? (
          <AppText variant="meta" tone="mute">
            {hiddenCount} gantungan kunci tidak dipajang karena pemeriksaan hak cipta.
          </AppText>
        ) : null}
      </View>

      <View style={styles.block}>
        <SectionHeader title="Warna" />
        <View style={styles.swatches}>
          {swatches.map((s) => (
            <View key={s.name} style={styles.swatch}>
              <View style={[styles.swatchColor, { backgroundColor: s.hex }, s.hex === colors.cream && styles.swatchBorder]} />
              <AppText variant="cardName">{s.name}</AppText>
              <AppText variant="meta" tone="mute">{s.hex}</AppText>
              <AppText variant="meta" tone="mute">{s.use}</AppText>
            </View>
          ))}
        </View>
      </View>

      <CollectionBanner
        title="Gelang bunga, dirangkai satu per satu"
        subtitle={`${flowerBracelets.length} model, warna berbeda tiap untai`}
        image={sample.cardImage}
        imageAlt={`Foto ${sample.name}`}
        ctaLabel="Lihat gelang bunga"
        onPress={() => router.push({ pathname: '/kategori/[slug]', params: { slug: 'gelang-bunga-manik' } })}
      />

      <View style={styles.block}>
        <SectionHeader title="Kategori" linkLabel="Lihat semua" href="/kategori" />
        <CategoryFilter categories={categories} value={category} onChange={setCategory} />
        <FilteredProducts products={activeProducts} categories={categories} category={category} onReset={() => setCategory('semua')} />
      </View>

      <View style={styles.block}>
        <SectionHeader title="Pita Baru" />
        <AppText variant="body" tone="mute">
          Pita emas hanya muncul pada produk yang masuk showcase Produk Baru bulan ini. Showcase belum diatur,
          jadi contoh di bawah memakai produk nyata dengan tanda contoh.
        </AppText>
        <View style={styles.row2}>
          <ProductCard product={sample} isNew liked={liked.includes(sample.slug)}
            onToggleLike={() => toggleLike(sample.slug)}
            onOpen={() => router.push({ pathname: '/produk/[slug]', params: { slug: sample.slug } })}
            onQuickAdd={() => { const v = firstAvailable(sample); if (v) add(lineFor(sample, v)); }} />
          <View style={{ flex: 1 }}><ProductCardSkeleton /></View>
        </View>
        <AppText variant="meta" tone="mute">Kanan: kerangka card saat produk sedang dimuat.</AppText>
      </View>

      <View style={styles.block}>
        <SectionHeader title="Pilihan warna dan bar beli" />
        <AppText variant="body" tone="mute">
          {crystal.name}: dua warna dengan harga berbeda. Harga di bar beli mengikuti warna yang dipilih.
        </AppText>
        <VariantPicker variants={crystal.variants} selected={variant} onSelect={setVariant} />
        <BuyBar price={chosen?.price ?? null} disabled={!chosen} disabledReason="Pilih warna dulu"
          onAdd={() => {
            if (!chosen) return;
            setBuyStatus(add(lineFor(crystal, chosen))
              ? `${crystal.name} (${chosen.label}) masuk keranjang. Isi keranjang: lihat angka di navigasi bawah.`
              : `Stok ${chosen.label} tinggal ${chosen.stock}, semuanya sudah di keranjang.`);
          }} />
        <AppText variant="meta" tone="success" aria-live="polite">{buyStatus}</AppText>
      </View>

      <View style={styles.block}>
        <SectionHeader title="Panel pemilik" />
        <AppText variant="body" tone="mute">Angka dihitung dari sheet produk. Penjualan masih nol karena belum ada transaksi.</AppText>
        <View style={styles.row2}>
          <StatTile label="Produk dipajang" value={String(activeProducts.length)} note={`${allVariants.length} warna`} />
          <StatTile label="Total stok" value={String(totalStock)} note="Semua warna" />
        </View>
        <StatTile label="Penjualan bulan ini" value="Rp 0" note="Belum ada transaksi tercatat" />
        <View style={[styles.panel, { gap: space.lg }]}>
          <AppText variant="cardName">Stok rendah</AppText>
          {lowStock.map((v, i) => (
            <View key={`${v.product}-${v.label}`} style={styles.stockRow}>
              <View style={{ flex: 1, gap: space.xs }}>
                <AppText variant="body" numberOfLines={1}>{v.product}</AppText>
                <AppText variant="meta" tone="mute">{v.label}</AppText>
                <StockBar stock={stocks[i]} capacity={10} threshold={2} />
              </View>
              <QuantityStepper value={stocks[i]} max={99} itemName={`stok ${v.product} ${v.label}`}
                onChange={(n) => setStocks((s) => s.map((x, j) => (j === i ? n : x)))} />
            </View>
          ))}
          <AppText variant="meta" tone="mute">Di galeri, perubahan stok tidak disimpan.</AppText>
        </View>
      </View>

      <View style={styles.block}>
        <SectionHeader title="Status pesanan" />
        <AppText variant="body" tone="mute">Contoh tampilan untuk pesanan yang sedang dikirim.</AppText>
        <View style={styles.panel}><OrderStepper current="Dikirim" /></View>
      </View>

      <View style={styles.block}>
        <SectionHeader title="Saat data gagal dimuat" />
        {loadState === 'error' ? (
          <StateView kind="error" title="Katalog belum termuat"
            message="Koneksi terputus saat mengambil produk. Periksa internet, lalu coba lagi."
            actionLabel="Coba lagi"
            onAction={() => { setLoadState('loading'); setTimeout(() => setLoadState('done'), 900); }} />
        ) : loadState === 'loading' ? (
          <View style={styles.row2}><ProductCardSkeleton /><ProductCardSkeleton /></View>
        ) : (
          <View style={{ gap: space.md }}>
            <AppText variant="body" tone="success">Katalog termuat.</AppText>
            <Button label="Ulangi contoh gagal muat" kind="secondary" compact onPress={() => setLoadState('error')} />
          </View>
        )}
      </View>

      <View style={styles.block}>
        <SectionHeader title="Form" />
        <TextField label="Nomor WhatsApp toko" value={wa}
          onChangeText={(t) => { setWa(t); setWaOk(false); }}
          keyboardType="phone-pad" inputMode="tel" autoComplete="tel"
          placeholder="08xxxxxxxxxx" error={waError}
          help={waOk ? 'Format nomor sudah benar.' : 'Dipakai untuk tombol pesan custom di halaman Tentang.'} />
        <Button label="Periksa format nomor" kind="secondary" onPress={checkWa}
          icon={<WhatsappLogoIcon size={18} color={colors.ink} />} />
      </View>

      <View style={styles.block}>
        <SectionHeader title="Tombol" />
        <Button label="Konfirmasi Pembayaran" loading={saving}
          onPress={() => { setSaving(true); setTimeout(() => setSaving(false), 1200); }} full />
        <Button label="Tolak Bukti Transfer" kind="secondary" onPress={() => setSaving(false)} full />
        <Button label="Kirim Pesanan" disabled onPress={() => {}} accessibilityHint="Isi nomor resi dulu" full />
        <AppText variant="meta" tone="mute">Tombol terakhir nonaktif karena nomor resi belum diisi.</AppText>
      </View>

      <View style={styles.block}>
        <SectionHeader title="Navigasi bawah" />
        <AppText variant="body" tone="mute">
          Contoh navigasi pelanggan. Di galeri, ketukan hanya memindah penanda aktif; layar tujuannya dibangun di Fase 1 sampai 3.
        </AppText>
        <BottomNav active={nav} onSelect={setNav} items={[
          { key: 'beranda', label: 'Beranda', icon: (c) => <HouseIcon size={22} color={c} /> },
          { key: 'kategori', label: 'Kategori', icon: (c) => <SquaresFourIcon size={22} color={c} /> },
          { key: 'keranjang', label: 'Keranjang', badge: inCart, icon: (c) => <HandbagSimpleIcon size={22} color={c} /> },
          { key: 'akun', label: 'Akun', icon: (c) => <UserIcon size={22} color={c} /> },
        ]} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.lg },
  row2: { flexDirection: 'row', gap: space.md },
  panel: { backgroundColor: colors.paper, borderRadius: radius.card, padding: space.lg },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  swatch: { width: '47%', gap: 2 },
  swatchColor: { height: 56, borderRadius: radius.photo, marginBottom: space.xs },
  swatchBorder: { borderWidth: 1, borderColor: colors.line },
});
