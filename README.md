# Mamaboen Crafts

Aplikasi e-shop kerajinan tangan Mamaboen (Android, iOS, web) untuk dua role: Pelanggan dan Pemilik Toko.
Stack: Expo (React Native) + TypeScript + Expo Router, Supabase. Arah desain: `DESIGN.md`; keputusan dan alasannya: `docs/design-decisions.md`.

## Status: Fase 4

Terhubung ke project Supabase **mamaboen-crafts** (ref `ejhilzxunbusiywdjyfg`, Singapura). Alamat server dan kunci publik ada di `src/lib/config.ts`, jadi aplikasi langsung tersambung tanpa `.env`. File `.env` (lihat `.env.example`) hanya perlu bila ingin menunjuk ke project Supabase lain.

| Rute | Isi |
|---|---|
| `/` | Beranda: pencarian, banner cerita toko, produk terbaru dengan filter kategori |
| `/kategori`, `/kategori/[slug]` | Daftar kategori dan produk per kategori |
| `/cari` | Cari kata + filter harga + hanya yang ada stok |
| `/produk/[slug]` | Detail, pilih warna, tambah ke keranjang (disembunyikan untuk pemilik) |
| `/tentang` | Video cerita, cerita toko, 3 langkah pembuatan, kontak (muncul setelah diisi) |
| `/keranjang` | Keranjang di perangkat; lanjut ke checkout |
| `/checkout` | Pilih alamat pengiriman, layanan kurir, catatan, buat pesanan |
| `/pesanan`, `/pesanan/[id]` | Daftar pesanan pelanggan, instruksi transfer, unggah bukti bayar, pelacakan status & resi, konfirmasi terima, batal |
| `/favorit` | Daftar produk yang disimpan pelanggan dengan ikon hati |
| `/akun`, `/akun/profil`, `/akun/alamat` | Akun, profil, alamat pengiriman |
| `/masuk`, `/daftar`, `/lupa-password`, `/atur-ulang-password` | Autentikasi email |
| `/showcase`, `/showcase/[month]` | Showcase bulanan (Unggulan dan Baru) dan arsip bulan sebelumnya |
| `/galeri` | Galeri komponen (khusus mode development) |

**Panel pemilik** (hanya akun ber-role owner; server menolak akun lain lewat RLS):

| Rute | Isi |
|---|---|
| `/kelola/produk` | Daftar semua produk, saring Stok rendah / Nonaktif, ubah stok cepat dengan alasan |
| `/kelola/produk/[id]` (`baru` untuk tambah) | Foto (maks 6), nama, kategori, bahan, deskripsi, varian + harga, stok awal, batas stok rendah, tampil/tersembunyi, hapus |
| `/kelola/produk/[id]/riwayat` | Riwayat stok: varian, alasan, catatan, waktu, pelaku |
| `/kelola/showcase`, `/kelola/showcase/[month]` | Showcase per bulan: tema, deskripsi, foto banner, produk Unggulan dan Baru dengan urutan |
| `/kelola/dashboard` | Dashboard pemilik: antrean tindakan (cek bayar, kirim, stok rendah), penjualan per periode (`sales_lines`), produk & kategori terlaris, ringkasan status pesanan, varian perlu diproduksi lagi |
| `/kelola/pesanan`, `/kelola/pesanan/[id]` | Daftar & detail pesanan masuk, verifikasi/tolak bukti transfer, proses, input resi, tandai selesai |
| `/kelola/ongkir` | Kelola wilayah, kurir, layanan, dan tarif ongkos kirim |
| `/kelola/kategori` | Nama, foto sampul, urutan kategori |
| `/kelola/tentang` | Judul, cerita, langkah pembuatan, WhatsApp, Instagram, kota, rekening transfer |

Navigasi bawah mengikuti role. Pelanggan: Beranda, Kategori, Keranjang, Akun. Pemilik: Dashboard, Pesanan, Produk, Showcase, Akun; Tampilan toko pelanggan, Kategori, Tarif pengiriman, dan Tentang ada di menu Akun (tampilan toko juga bisa dibuka langsung dari Dashboard).

## Menjalankan

```bash
npm install
npx expo start          # buka di Expo Go atau browser (tekan w)
npm run lint
npm run typecheck
npm run build:web       # hasil ke dist/
```

## Data produk

`content/products.json` (dari foto) dan `content/harga-stok.json` (dari sheet pemilik) adalah sumber data.
Setelah mengubah salah satunya:

```bash
node scripts/build-catalog.mjs   # menulis src/data/catalog.generated.ts dan supabase/seed.sql
```

Produk yang ditandai perlu cek hak cipta tersimpan dengan `is_active = false` dan tidak tampil ke pelanggan.

## Supabase

Project sudah dibuat dan migrasi + data awal sudah dipasang. Yang masih perlu dilakukan pemilik:

1. **Jadikan akun pemilik.** Daftar dulu lewat aplikasi, lalu di Supabase SQL editor:
   `update profiles set role = 'owner' where id = (select id from auth.users where email = 'EMAIL_PEMILIK');`
2. **Atur tautan email.** Supabase Dashboard > Authentication > URL Configuration: tambahkan `mamaboen://**` dan alamat web aplikasi ke Redirect URLs, supaya tautan reset password kembali ke aplikasi.
3. Jadwalkan `select public.expire_unpaid_orders();` tiap 15 menit (pg_cron) sebelum Fase 3.

Foto 7 produk awal dibundel di aplikasi (`src/data/images.ts`, dikenali dari path `<slug>/detail.jpg`). Foto yang diunggah pemilik diperkecil ke 1600 px lalu disimpan di bucket `product-images` (produk) dan `store-media` (banner showcase, sampul kategori, foto langkah).

Uji klik di browser dengan Supabase tiruan: `npm run build:web`, sajikan `dist/` di port 8765, lalu
`python3 tests/e2e/fase1_clickthrough.py <folder>` dan `python3 tests/e2e/fase2_clickthrough.py <folder> <foto.jpg>`.

Uji alur database tanpa server: `node supabase/test-flow.mjs .` dari folder yang berisi `node_modules/@electric-sql/pglite` (lihat komentar di file).
# MamaboenCrafts
