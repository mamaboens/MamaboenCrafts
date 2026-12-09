# Keputusan desain (antislop R-31)

Arah: `DESIGN.md` (di project Mamaboen Craft App). Design Read: aplikasi e-shop kerajinan tangan untuk pelanggan dan pemilik toko, bahasa visual butik hangat. Dial: **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Alasan satu baris per keputusan

| Keputusan | Alasan |
|---|---|
| Latar krem `#FAF6EE` | Terasa hangat dan buatan tangan, tidak dingin seperti putih bersih. |
| Hijau hutan `#10302A` hanya untuk banner/splash/pesanan berhasil | Blok gelap menandai momen; dipakai terus akan kehilangan arti. |
| Emas `#E0A21A` satu-satunya aksen | Satu warna aksi membuat langkah berikutnya selalu jelas. |
| Emas tua `#9A6205` untuk harga dan tautan | Emas terang tidak lolos kontras di krem; versi tua 4.7:1. |
| Plus Jakarta Sans, satu keluarga | Dibuat foundry Indonesia, terbaca baik di ukuran kecil, punya angka tabular untuk harga. |
| Angka besar weight 400 | Kesan tenang ala butik datang dari ukuran dan ruang, bukan dari tebal huruf. |
| Radius bertingkat 24/20/16/12/pill | Banner, card, foto, input, dan kontrol bisa dibedakan dari bentuknya. |
| Pill untuk tombol, chip, pencarian | Membedakan "bisa diketuk" dari wadah (card/banner) yang radiusnya tetap. |
| Satu bayangan tipis, hanya card produk dan tombol ikon di atas foto | Menandai benda yang bisa diambil; sisanya datar. |
| Grid produk 2 kolom | Kerajinan butuh foto cukup besar untuk melihat tekstur manik. |
| Varian berupa pill berteks, bukan lingkaran | Varian Mamaboen adalah nama warna, bukan ukuran angka. |
| Pita "Baru" | Status nyata dari showcase Produk Baru bulan berjalan; tidak dipasang tanpa data showcase. |
| Panah kecil hanya pada tautan "Lihat semua" | Tautan itu memang berpindah ke daftar lengkap; tombol lain tanpa panah. |
| Ikon Phosphor regular | Ujung garis membulat cocok dengan karakter kerajinan; dipilih per kebutuhan, bukan default pustaka. |
| Tema terang saja, tanpa toggle gelap | Identitas toko adalah krem hangat + foto berlatar hangat; mode gelap akan mengubah cara foto produk terlihat. Ditinjau ulang bila pelanggan meminta. |
| Navigasi bawah gelap (night) | Satu-satunya elemen gelap yang selalu tampil, agar terpisah jelas dari konten krem. |
| Item navigasi aktif: lingkaran emas + label | Penanda aktif tidak bergantung pada warna saja. |
| MOTION 1: hanya respons tekan (skala 0.98) | Kesan butik tenang; tidak ada animasi masuk atau loop. |
| Batas input `#8F877C` | Batas field harus 3:1 terhadap putih agar input terlihat (WCAG 1.4.11). |
| Navigasi pemilik: Beranda, Produk, Showcase, Akun | Dua tugas mingguan pemilik (stok dan showcase) satu ketukan; Dashboard dan Pesanan ditambah saat layarnya ada (Fase 3 dan 4), bukan tab kosong. |
| Panel produk dibuka dengan semua produk + chip saringan | Semua produk langsung terlihat dengan hitungan chip Semua, Stok rendah, dan Nonaktif, tanpa kartu angka ringkasan. |
| Ubah stok: tulis jumlah sekarang, bukan selisih | Pemilik menghitung isi rak; aplikasi yang menghitung selisih dan mencatatnya dengan alasan. |
| Stok varian lama tidak bisa diubah di form produk | Semua perubahan stok lewat satu jalur yang tercatat di riwayat. |
| Konfirmasi hapus di tempat, bukan dialog | Dialog browser memutus pembaca layar dan tidak cocok dengan gaya butik; teks konfirmasi menyebut apa yang hilang. |
| Banner showcase memakai foto produk unggulan pertama bila tanpa foto banner | Pemilik tidak wajib membuat grafis; foto produk sudah berlatar hangat. |
| Satu banner hijau di beranda | Bila showcase ada, banner hijau dipakai showcase dan Tentang turun jadi kartu putih (DESIGN.md: satu banner per layar). |
| Kolom cari: cincin fokus 2px di wadah pill | Outline bawaan browser 1px dan terpotong sudut membulat. |
| Halaman Favorit di menu Akun (bukan tab baru) | Menjaga navigasi bawah pelanggan tetap 4 tab tenang sambil memberi tujuan nyata untuk ikon hati. |
| Halaman 404 kustom dengan bahasa butik | Tautan nyasar tetap membawa pengguna kembali ke beranda tanpa tampilan error mentah. |
| KeyboardAvoidingView + pull-to-refresh di Screen | Form panjang di ponsel tidak tertutup keyboard dan katalog mudah disegarkan ulang. |
| Banner hijau hutan pada pesanan yang baru dibuat | Menandai momen selesai checkout sesuai aturan DESIGN.md (forest = momen spesial). |
| Bukti transfer lewat signed URL bucket private | Foto bukti bayar hanya bisa dibuka pemesan dan pemilik, tidak pernah publik. |
| Pengaturan rekening bank digabung di Kelola Tentang & Kontak | Semua info toko (kontak + rekening transfer) tersimpan di satu tabel store_profile. |
| Tab Pesanan pemilik menampilkan badge jumlah yang perlu tindakan | Pemilik langsung melihat pesanan yang menunggu cek bayar, proses, atau resi. |
| Navigasi pemilik 5 tab: Dashboard, Pesanan, Produk, Showcase, Akun | Pas di layar 390 px tanpa overflow; tampilan toko pelanggan tetap 1 ketukan dari Dashboard dan Akun. |
| Dashboard dibuka dengan bagian Perlu ditangani | Keputusan pertama pemilik saat membuka aplikasi adalah pesanan yang menunggu cek bayar/kirim dan stok rendah, baru angka penjualan. |
| Penjualan Dashboard diambil murni dari view sales_lines | Hanya pesanan Dibayar sampai Selesai yang dihitung; tanpa angka tiruan atau persentase perbandingan bila belum ada data. |

## Keputusan pemilik (antislop R-37)

1. **Overline UPPERCASE dengan tracking lebar** di splash/banner: **dibuang** (keputusan pemilik, 9 Des 2026). DESIGN.md bagian Overline tidak dipakai.
2. **Gantungan kunci karakter pihak lain**: **ditarik** (keputusan pemilik, 9 Des 2026). Tiga produk tetap tersimpan dengan status nonaktif dan tidak terlihat pelanggan; pemilik bisa menghapusnya dari panel.
3. **Pill di semua kontrol** (R-11). Dipakai, tetapi card, banner, foto, dan input tetap memakai radius berbeda sehingga tidak "semua pill".

## Logo

Logo dan ikon resmi Mamaboen Craft memakai motif mandala manik bunga (terakota, hijau sage, emas, mutiara krem) di atas latar krem `#FAF6EE`. Ikon aplikasi, adaptive icon Android (dengan safe-zone 62% dan siluet monochrome), splash screen, favicon, dan header dalam aplikasi (`Beranda`, `Tentang`, `Masuk`) sudah memakai aset resmi tersebut. Latar splash memakai krem `#FAF6EE` agar warna hijau sage dan terakota logo tetap kontras dan menyatu dengan layar pembuka.
