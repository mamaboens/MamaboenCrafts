/**
 * Design tokens Mamaboen Crafts, diturunkan dari DESIGN.md.
 * Alasan tiap keputusan (antislop R-31) ada di docs/design-decisions.md.
 */

export const colors = {
  cream: '#FAF6EE', // latar layar belanja
  paper: '#FFFFFF', // card, input, tombol ikon
  sand: '#F3E6C8', // latar foto produk, track progress
  forest: '#10302A', // momen: splash, banner koleksi, pesanan berhasil
  night: '#141414', // navigasi bawah, teks di atas emas
  gold: '#E0A21A', // satu-satunya aksen aksi
  goldDeep: '#9A6205', // teks harga & link di permukaan terang (4.7:1 di cream)
  ivory: '#F5EBD6', // teks di atas forest
  ink: '#1F1B16', // teks utama
  mute: '#766E64', // teks sekunder (4.7:1 di cream)
  line: '#ECE5D8', // outline chip, pemisah halus (dekoratif)
  field: '#8F877C', // batas input form: 3.6:1 di putih (WCAG 1.4.11)
  heart: '#E4572E', // favorit terisi, badge jumlah keranjang
  danger: '#B3261E', // pesan error (5.9:1 di cream)
  success: '#2E6B3F', // konfirmasi (6.1:1 di cream)
} as const;

export const radius = {
  banner: 24,
  card: 20,
  photo: 16,
  control: 12, // input form multi-baris, toast
  pill: 999, // tombol, chip, pencarian
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  section: 28,
  screen: 20,
} as const;

export const font = {
  light: 'PlusJakartaSans_300Light',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
} as const;

/** Skala tipografi DESIGN.md bagian 3. Angka besar selalu weight 400. */
export const type = {
  hero: { fontFamily: font.light, fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  priceDisplay: { fontFamily: font.regular, fontSize: 32, lineHeight: 36, fontVariant: ['tabular-nums'] as const },
  productTitle: { fontFamily: font.medium, fontSize: 26, lineHeight: 32 },
  greeting: { fontFamily: font.medium, fontSize: 22, lineHeight: 28 },
  section: { fontFamily: font.medium, fontSize: 20, lineHeight: 26 },
  screenTitle: { fontFamily: font.medium, fontSize: 18, lineHeight: 24 },
  price: { fontFamily: font.regular, fontSize: 18, lineHeight: 24, fontVariant: ['tabular-nums'] as const },
  button: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20 },
  cardName: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 21 },
  link: { fontFamily: font.medium, fontSize: 13, lineHeight: 18 },
  meta: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
} as const;

export const shadow = {
  /** Satu-satunya elevasi: card produk dan tombol ikon di atas foto. */
  card: {
    shadowColor: '#1F1B16',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

/** MOTION 1: hanya respons sentuhan. Durasi dalam ms. */
export const motion = { press: 120, select: 150, like: 200, cartPulse: 250 } as const;

export const touch = { min: 44 } as const;
