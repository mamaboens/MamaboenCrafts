# DESIGN.md — Mamaboen Crafts

Bahasa visual untuk **mobile e-shop Mamaboen Crafts** (produk kerajinan tangan).
Diturunkan dari kualitas visual referensi: layout, warna, bentuk, ritme, dan cara foto produk diperlakukan. **Konten referensi tidak dipakai**: nama brand, slogan, nama produk, harga, nama orang, foto, dan kategori di screenshot tidak boleh disalin.

---

## 1. Identity

**Satu kalimat:** toko kerajinan tangan yang terasa seperti butik: hangat, tenang, sedikit mewah, dengan foto produk sebagai bintang dan satu warna emas sebagai penunjuk aksi.

**Karakter**
- **Butik, bukan marketplace.** Sedikit produk per layar, foto besar, banyak ruang napas. Pengunjung diajak "melihat-lihat", bukan dikejar promo.
- **Hangat dan buatan tangan.** Latar krem (bukan putih dingin), sudut membulat lembut, cahaya foto natural.
- **Kontras yang terkendali.** Hijau hutan gelap untuk momen penting (pembuka, banner koleksi), krem untuk belanja sehari-hari, emas hanya untuk aksi.
- Satu layar = satu hal utama: satu koleksi, satu produk, atau satu keputusan.

**Yang dihindari:** gaya marketplace (badge diskon merah, countdown, banyak warna promo), ikon warna-warni, gradient pelangi, border tebal, layout padat 3 kolom.

---

## 2. Palette

| Token | Hex (perkiraan) | Dipakai untuk |
|---|---|---|
| `cream` | `#FAF6EE` | Latar layar utama (home, katalog, detail, keranjang) |
| `paper` | `#FFFFFF` | Card produk, input pencarian, tombol ikon bulat, sheet detail |
| `sand` | `#F3E6C8` | Latar foto produk (studio backdrop), placeholder gambar, tag kategori lembut |
| `forest` | `#10302A` | Hero splash, banner koleksi, layar konfirmasi pesanan. Permukaan "momen spesial" |
| `night` | `#141414` | Navigasi bawah melayang, teks di atas emas |
| `gold` | `#E0A21A` | **Satu-satunya aksen:** CTA utama, chip aktif, nav aktif, ukuran/varian terpilih, pita "Baru" |
| `gold-deep` | `#9A6205` | Teks harga dan link teks ("Lihat semua", "Selengkapnya") di atas `cream`/`paper` |
| `ivory` | `#F5EBD6` | Teks dan judul di atas `forest` |
| `ink` | `#1F1B16` | Teks utama, judul, ikon aktif di permukaan terang |
| `mute` | `#766E64` | Teks sekunder: material, sub-info, placeholder, ikon tidak aktif |
| `line` | `#ECE5D8` | Outline chip tidak aktif, pemisah halus (jarang) |
| `heart` | `#E4572E` | Hanya ikon favorit terisi dan titik notifikasi (≤ 8px). Bukan untuk blok |

**Aturan pakai warna**
1. **Emas selalu dengan teks/ikon `night` atau `ink`.** Teks emas terang (`gold`) di atas krem/putih tidak boleh (kontras gagal). Untuk teks berwarna emas di permukaan terang, pakai `gold-deep`.
2. **Satu blok emas besar per layar**: satu CTA utama (misal "Tambah ke Keranjang") atau satu chip aktif + nav aktif. Jangan dua tombol emas berdampingan.
3. **`forest` = momen.** Dipakai untuk splash/onboarding, banner koleksi di home, dan layar sukses pesanan. Di atasnya, judul `ivory`, CTA `gold`. Jangan dipakai sebagai latar halaman katalog panjang.
4. **Foto produk selalu di atas `sand` atau latar foto natural yang hangat**, bukan di atas putih bersih. Ini yang membuat katalog terasa "butik".
5. Kedalaman datang dari lapisan `cream` → `paper` → foto, plus shadow yang sangat lembut. Tidak ada gradient dekoratif. Pengecualian: scrim gelap tipis di bagian bawah foto full-bleed agar teks terbaca.
6. Status pesanan tidak memakai warna ramai: ikon + label dalam pill `line` outline. Hanya status "perlu tindakan" yang boleh memakai pill `gold`.

**Kontras yang sudah dicek (WCAG):** `ink` di `cream` 15.9:1 · `night` di `gold` 7.6:1 · `gold` di `forest` 6.3:1 · `ivory` di `forest` 12:1 · `mute` di `cream` 4.7:1 · `gold-deep` di `cream` ≥ 4.5:1.

---

## 3. Typography

**Satu keluarga:** **Plus Jakarta Sans** (Google Fonts, dibuat oleh foundry Indonesia, cocok untuk brand lokal). Tidak ada font kedua, tidak ada serif.
Kesan elegan referensi (yang aslinya memakai serif) dipindahkan ke **ukuran besar + weight ringan + tracking sedikit rapat**, bukan ke font tambahan.

| Peran | Ukuran / line-height | Weight | Catatan |
|---|---|---|---|
| Hero display (splash, banner) | 40 / 44 | **300–400** | Dua baris maksimal, tracking −2%. Satu kata boleh diberi warna `gold` di atas `forest` |
| Price display (detail produk) | 32 / 36 | **400** | Angka besar sengaja tidak tebal. Tabular figures |
| Screen title | 18 / 24 | 500 | Di tengah header detail |
| Greeting / nama user | 22 / 28 | 500 | Di header home, baris kecil `mute` di atasnya |
| Section title | 20 / 26 | 500 | "Kategori", "Koleksi baru", rata kiri |
| Product name (detail) | 26 / 32 | 500 | |
| Product name (card) | 14 / 20 | 600 | Satu baris, terpotong elipsis |
| Price (card) | 18 / 24 | **400** | `gold-deep`, tabular figures |
| Body | 14 / 21 | 400 | Deskripsi produk, `mute`, maksimal 3 baris lalu "Selengkapnya" |
| Meta / material | 12 / 16 | 400 | "Bahan • Ukuran", pemisah titik tengah, `mute` |
| Overline (khusus hero) | 11 / 16 | 500 | UPPERCASE, tracking +20%. **Hanya** di splash/banner `forest`, maksimal satu per layar |
| Button | 15 / 20 | 500–600 | |

**Aturan**
- **Angka besar (harga, total, statistik) selalu weight 400.** Kemewahan datang dari ukuran dan ruang, bukan dari bold.
- Weight tertinggi di UI adalah 600, hanya untuk nama produk di card kecil (supaya terbaca di ukuran 14).
- Sentence case di semua tempat kecuali overline hero.
- Harga format `Rp 185.000` dengan tabular figures supaya rata di grid.

---

## 4. Komponen

### Radius (hierarki)
| Elemen | Radius |
|---|---|
| Frame foto hero / detail (sudut bawah) | 0 (full-bleed) atau 32 |
| Banner koleksi | 24 |
| Card produk | 20 |
| Foto di dalam card | 16 |
| Tombol, chip, input pencarian, nav, pill harga | **pill (penuh)** |
| Tombol ikon | lingkaran 40–44 |
| Selektor ukuran/varian | lingkaran 48 |

### Layout layar (pola dari referensi)

**A. Splash / onboarding — "foto penuh + teks di atas"**
```
┌──────────────────────────┐
│ OVERLINE BRAND           │  ← forest/foto full-bleed
│ ───                      │
│ Judul hero dua baris     │  ← 40, weight 300–400, ivory (+1 kata gold)
│ TAGLINE KECIL            │
│                          │
│        [ foto produk ]   │
│                          │
│ (◉››   Mulai belanja   ↗)│  ← pill kaca gelap, knob gold bisa digeser
└──────────────────────────┘
```

**B. Home — "struktur krem dengan satu banner gelap"**
```
┌──────────────────────────┐
│ ◯ Salam,             (🔔)│  ← avatar bulat, tombol ikon paper
│   Nama                   │
│ [🔍 Cari kerajinan… ] (⚙)│  ← pencarian pill + tombol filter bulat
│ ┌──────────────────────┐ │
│ │ overline             │ │  ← banner forest, radius 24
│ │ Judul koleksi  [foto]│ │
│ │ ( Belanja → )        │ │  ← pill gold
│ └──────────────────────┘ │
│ Kategori        Lihat semua›│
│ (●Semua)( Tas )( Dekor )( … │  ← chip geser, aktif = gold
│ ┌──────────┐ ┌──────────┐ │
│ │▮Baru   ♡ │ │▮Baru   ♡ │ │  ← grid 2 kolom
│ │  [foto]  │ │  [foto]  │ │
│ │ Nama     │ │ Nama     │ │
│ │ Bahan    │ │ Bahan    │ │
│ │ Rp…  (🛍)│ │ Rp…  (🛍)│ │
│ └──────────┘ └──────────┘ │
│      ( ● ◯ ◯ ◯ )          │  ← nav night melayang
└──────────────────────────┘
```

**C. Detail produk — "foto setengah layar + sheet krem"**
```
┌──────────────────────────┐
│ (‹)     Detail       (⇪) │  ← tombol ikon paper di atas foto
│                          │
│       [ foto besar ]     │  ± 50–55% tinggi layar
│                          │
├──────────────────────────┤
│ Nama produk          (♥) │
│ Bahan • Koleksi          │
│ Pilih ukuran/warna       │
│ (●)(◯)(◯)(◯)(◯)          │
│ Deskripsi 3 baris…       │
│ Selengkapnya →           │
│ ( Rp 185.000 )( 🛍 Tambah ke Keranjang )│  ← pill harga paper + CTA gold
└──────────────────────────┘
```

### Card produk
- Latar `paper`, radius 20, shadow sangat lembut (`0 4 16 rgba(31,27,22,0.06)`), tanpa border. Padding 8 di sekitar foto, 12 untuk teks.
- Foto rasio 1:1 di atas `sand`, radius 16.
- **Pita "Baru"**: tab vertikal kecil `gold` di kiri atas foto, teks `night` caption. Maksimal satu pita per card.
- **Favorit**: tombol ikon bulat `paper` 32 di kanan atas foto; terisi `heart` bila disukai.
- Bawah: nama (1 baris) → meta (1 baris) → baris harga `gold-deep` + tombol tas bulat outline `line` di kanan.
- Seluruh card bisa diketuk; tombol tas = tambah cepat.

### Banner koleksi
- `forest`, radius 24, tinggi ±160. Teks di kiri (overline `gold`, judul `ivory` 26/30 weight 400, sub 13 `ivory` 70%), foto produk di kanan tanpa kotak (menyatu ke banner).
- Satu CTA pill `gold` kecil (tinggi 36) dengan panah.
- Hanya satu banner per layar; jika ada beberapa koleksi, jadikan carousel dengan indikator titik.

### Tombol
- **Primer:** pill `gold`, teks `night` weight 600, tinggi 52, ikon opsional di kiri. Satu per layar.
- **Pill harga (pasangan CTA):** pill `paper` dengan harga display 400, di kiri tombol primer. Bersama-sama membentuk "bar beli" di bawah layar detail.
- **Sekunder:** pill outline `ink` 1px, teks `ink`, tinggi 44.
- **Di atas `forest`:** pill `gold` (primer) atau pill kaca (`ivory` 12% + blur) untuk aksi swipe.
- **Tombol ikon:** lingkaran `paper` dengan ikon outline 1.5px `ink`. Di atas foto, tambahkan shadow lembut.
- **Tertiary:** teks `gold-deep` 13 weight 500 + panah kecil ("Lihat semua ›", "Selengkapnya →"). Tanpa kotak.

### Chip kategori
- Pill tinggi 36, padding horizontal 16.
- Aktif: latar `gold`, teks `night`. Tidak aktif: latar `paper`, outline `line`, teks `ink` 80%.
- Berderet horizontal, boleh terpotong di tepi kanan (sinyal bisa digeser).

### Selektor varian (ukuran, warna, motif)
- Lingkaran 48, outline `line`, angka/label di tengah 15 weight 400.
- Terpilih: isi `gold`, teks `night`. Untuk warna: lingkaran berisi warna + cincin `gold` 2px saat terpilih.
- Varian habis: teks `mute` 50% + garis diagonal tipis, tetap terlihat tapi tidak bisa diketuk.

### Input pencarian
Pill `paper`, tinggi 48, ikon kaca pembesar `mute` di kiri, placeholder `mute`, tanpa border. Tombol filter = tombol ikon bulat terpisah di kanan.

### Navigasi bawah (melayang)
- Pill `night`, tinggi 64, jarak 16 dari tepi bawah, lebar ±70% layar, di tengah.
- 4 ikon dalam lingkaran 48. Aktif: lingkaran `gold` dengan ikon `night`. Tidak aktif: lingkaran `#FFFFFF` 8%, ikon `ivory` 70%.
- Tanpa label teks. Konten di bawahnya perlu bottom padding ±100.
- Badge jumlah keranjang: titik `heart` dengan angka 10px `paper` di pojok ikon.

### Chart & meter (referensi tidak memuat chart; diturunkan dengan bahasa yang sama)
Dipakai untuk rating, stok, pelacakan pesanan, dan (nanti) dashboard penjual.
- **Progress bar (misal "Sisa stok", "Menuju gratis ongkir"):** track `sand`, isi `gold`, tinggi 6, radius pill. Label kiri caption `mute`, nilai kanan 14 weight 400.
- **Meter lingkaran (misal rating rata-rata, target penjualan):** ring 8–10 ujung membulat, isi `gold`, track `sand`; nilai di tengah memakai price display (weight 400).
- **Stepper pelacakan pesanan:** titik 12 terhubung garis 2px. Selesai = `gold` terisi, sekarang = `gold` dengan cincin luar, belum = outline `line`. Label di samping, waktu caption `mute`.
- **Rating bintang:** 5 bintang 14px, terisi `gold`, kosong `line`. Angka rating di kiri (14, weight 500), jumlah ulasan `mute`.
- **Bar chart (dashboard penjual):** batang pill di atas, satu batang sorotan `gold`, sisanya `sand`. Tanpa grid, tanpa garis sumbu. Label caption `mute`.
- **Line chart:** garis 2px `gold-deep`, tanpa area gradient, satu titik penanda di nilai terkini. Satu seri sorotan saja.
- Satu chart per card `paper`. Selalu ada satu angka utama (weight 400) sebagai judul visual; chart hanya pendukung.

---

## 5. Density

**Lega, khas butik.** Satu kolom struktur, grid produk 2 kolom, ±2,5 baris produk terlihat di layar home sebelum menggulir.

| Properti | Nilai |
|---|---|
| Padding layar | 20 horizontal |
| Jarak antar card produk (grid) | 12 |
| Jarak antar blok bagian | 24–28 |
| Padding dalam card | 8 (foto) / 12 (teks) |
| Padding sheet detail | 24 |
| Tinggi foto detail | 50–55% layar |
| Target sentuh minimum | 44 × 44 |
| Teks per card produk | nama 1 baris + meta 1 baris + harga |
| Produk per layar katalog | 4–6 terlihat |

Aturan:
- Jangan pernah grid 3 kolom di ponsel. Produk kerajinan butuh foto yang cukup besar untuk melihat detail tekstur.
- Kalau layar butuh lebih dari satu CTA emas atau lebih dari satu banner `forest`, pecah jadi dua layar.
- Harga dan CTA beli selalu di zona jempol (bar bawah tetap / sticky di detail produk).

---

## 6. Dials

### ENERGY: **2 / 3**
Kontras ada (hijau hutan vs krem, satu emas), tapi suasana tetap tenang dan hangat. Energi muncul di momen tertentu (splash, banner, CTA), bukan di seluruh layar. Tidak ada warna promo yang berteriak.

### RHYTHM: **2 / 3**
Teratur: grid 2 kolom yang berulang, chip berderet, jarak seragam. Variasi datang dari pergantian **tipe layar** (foto penuh → struktur krem → foto setengah + sheet) dan satu banner gelap yang memutus deretan krem. Bentuk konsisten, tidak acak.

### MOTION: **1 / 3**
Pelan, halus, hanya sebagai respons. Kesan butik = tidak ada yang melompat-lompat.
- Tekan card/tombol: skala 0.98, 120ms.
- Chip/varian terpilih: isi emas memudar masuk 150ms.
- Favorit: hati terisi dengan sedikit membesar (1 → 1.15 → 1), 200ms.
- Tambah ke keranjang: badge keranjang berdenyut sekali, 250ms. Tanpa animasi "produk terbang".
- Pindah ke detail: foto produk shared-element dari card ke hero, 280ms ease-out.
- Splash: knob emas digeser oleh user (bukan animasi otomatis).
- Tidak ada parallax, auto-carousel cepat, atau animasi masuk berurutan di setiap card. Hormati `reduced motion`.

---

## 7. Fotografi produk (bagian penting bahasa visual ini)
- Cahaya natural hangat dari samping, bayangan lembut, latar netral hangat (`sand`, linen, kayu muda, batu) dengan satu elemen pendukung (daun/bunga kering) maksimal.
- Produk di tengah, mengisi ±60–70% frame, rasio 1:1 untuk card dan 4:5 untuk detail.
- Konsisten satu set gaya foto untuk seluruh katalog; lebih penting daripada kualitas kamera.
- Tanpa teks/watermark di atas foto produk.

---

## 8. Do & Don't

**Do**
- Biarkan foto produk dan satu angka/CTA jadi bintang di tiap layar.
- Pakai `forest` untuk momen, `cream` untuk belanja.
- Pakai pill untuk semua yang bisa diketuk, radius 20–24 untuk wadah.
- Tulis angka besar dengan weight 400.

**Don't**
- Jangan tambah warna aksen kedua (tidak ada merah promo, biru link, dsb.).
- Jangan bold untuk harga atau angka besar.
- Jangan teks `gold` terang di atas krem/putih; pakai `gold-deep`.
- Jangan grid 3 kolom, badge diskon bertumpuk, atau countdown.
- Jangan salin nama brand, slogan, nama produk, harga, foto, atau orang dari screenshot referensi.

---

## 9. Token ringkas (siap pakai, React Native / Expo)

```ts
export const colors = {
  cream: '#FAF6EE',
  paper: '#FFFFFF',
  sand: '#F3E6C8',
  forest: '#10302A',
  night: '#141414',
  gold: '#E0A21A',
  goldDeep: '#9A6205',
  ivory: '#F5EBD6',
  ink: '#1F1B16',
  mute: '#766E64',
  line: '#ECE5D8',
  heart: '#E4572E',
};

export const radius = { banner: 24, card: 20, photo: 16, pill: 999, icon: 22 };
export const space = { screen: 20, grid: 12, section: 26, cardText: 12, sheet: 24 };
export const font = {
  family: 'PlusJakartaSans', // @expo-google-fonts/plus-jakarta-sans
  display: '300',   // hero
  number: '400',    // harga & angka besar
  title: '500',
  emphasis: '600',  // nama produk di card, label tombol (maks)
};
export const shadow = {
  card: { shadowColor: '#1F1B16', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
};
export const motion = { press: 120, select: 150, like: 200, cartPulse: 250, sharedPhoto: 280 };
```
