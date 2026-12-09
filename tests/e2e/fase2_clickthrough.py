"""Klik-uji Fase 2 (panel pemilik + showcase pelanggan) di viewport ponsel dengan Supabase tiruan.
Jalankan: python3 tests/e2e/fase2_clickthrough.py <folder-screenshot> <foto-uji.jpg>
"""
import json, re, sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from playwright.sync_api import sync_playwright
from mock_supabase import MockSupabase, EMAIL, PASSWORD

BASE = 'http://127.0.0.1:8765'
OUT, PHOTO = sys.argv[1], sys.argv[2]
log, errors = [], []
rec = lambda n, ok, d='': log.append(('PASS' if ok else 'FAIL', n, d))
CARD = '[role=link][aria-label*="Rp"]:visible'


def page(b, mock):
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    ctx.route('https://ejhilzxunbusiywdjyfg.supabase.co/**', mock.handle)
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.on('pageerror', lambda e: errors.append(str(e)))
    return ctx, pg


def login(pg):
    pg.goto(BASE + '/masuk', wait_until='networkidle')
    pg.get_by_role('textbox', name='Email').fill(EMAIL)
    pg.get_by_label('Password', exact=True).fill(PASSWORD)
    pg.get_by_role('button', name='Masuk').click()
    pg.wait_for_timeout(800)


def overflow(pg, label):
    ow = pg.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    rec(f'{label}: tanpa overflow horizontal', ow[0] <= ow[1], str(ow))


def rpc(mock, fn):
    return [json.loads(c.split(' ', 2)[2]) for c in mock.calls if c.startswith(f'RPC {fn} ')]


def visible_text(pg, t):
    return pg.get_by_text(t).first.is_visible()


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

    # ===== Akses: tamu dan pelanggan tidak bisa membuka panel
    guest = MockSupabase()
    ctx, pg = page(b, guest)
    pg.goto(BASE + '/kelola/produk', wait_until='networkidle')
    pg.wait_for_url('**/masuk**', timeout=6000)
    rec('Tamu buka /kelola/produk -> diarahkan ke Masuk', '/masuk' in pg.url)
    ctx.close()

    cust = MockSupabase(role='customer')
    ctx, pg = page(b, cust)
    login(pg)
    pg.goto(BASE + '/kelola/produk', wait_until='networkidle')
    pg.get_by_text('Halaman ini untuk pemilik toko').wait_for(timeout=6000)
    rec('Pelanggan buka /kelola/produk -> pesan khusus pemilik', True)
    rec('Pelanggan: tab Keranjang ada, tab Produk tidak', pg.get_by_role('tab', name='Produk').count() == 0)
    ctx.close()

    # ===== Pemilik
    mock = MockSupabase(role='owner')
    ctx, pg = page(b, mock)
    login(pg)
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.get_by_role('tab', name='Produk').wait_for(timeout=6000)
    tabs = pg.locator('[role=tab][aria-label]:visible').evaluate_all('els => els.map(e => e.getAttribute("aria-label"))')
    rec('Pemilik: navigasi Beranda, Produk, Showcase, Akun', [t for t in tabs if t in ('Beranda', 'Produk', 'Showcase', 'Akun', 'Keranjang')] == ['Beranda', 'Produk', 'Showcase', 'Akun'], str(tabs))

    pg.get_by_role('tab', name='Produk').click()
    pg.wait_for_url('**/kelola/produk')
    pg.get_by_role('heading', name='Strap Manik Pastel').wait_for(timeout=6000)
    n = pg.get_by_role('heading', level=2).count()
    rec('Daftar produk pemilik: 10 produk termasuk nonaktif', n == 10, str(n))
    pg.get_by_role('tab', name=re.compile(r'^Nonaktif \(3\)')).click()
    n = pg.get_by_role('heading', level=2).count()
    rec('Saring Nonaktif -> 3 gantungan kunci', n == 3 and visible_text(pg, 'Nonaktif, tidak tampil di toko'), str(n))
    low = pg.get_by_role('tab', name=re.compile(r'^Stok rendah')).get_attribute('aria-label')
    pg.get_by_role('tab', name=re.compile(r'^Stok rendah')).click()
    n_low = pg.get_by_role('heading', level=2).count()
    rec('Saring Stok rendah: jumlah di chip = jumlah kartu', f'({n_low})' in low, f'{low} / {n_low} kartu')
    pg.get_by_role('tab', name=re.compile(r'^Semua')).click()

    # Stok cepat
    pg.get_by_role('searchbox', name='Cari produk').fill('strap')
    pg.wait_for_timeout(200)
    rec('Cari di panel: "strap" -> 1 produk', pg.get_by_role('heading', level=2).count() == 1)
    pg.get_by_role('button', name='Ubah stok').first.click()
    pg.get_by_role('button', name='Simpan stok').click()
    rec('Simpan tanpa perubahan -> pesan "Stok belum berubah"', visible_text(pg, 'Stok belum berubah'))
    plus = pg.get_by_role('button', name='Tambah stok Strap Manik Pastel Pink Peach')
    plus.click(); plus.click()
    rec('Tambah 2 -> keterangan "bertambah 2"', visible_text(pg, 'Sebelumnya 10, bertambah 2.'))
    rec('Alasan bawaan untuk penambahan: Produksi baru', pg.get_by_role('radio', name='Produksi baru').get_attribute('aria-checked') == 'true')
    pg.get_by_role('textbox', name='Catatan (boleh kosong)').fill('Batch Desember')
    pg.screenshot(path=f'{OUT}/kelola-produk-stok.png')
    overflow(pg, 'Kelola produk (editor stok terbuka)')
    pg.get_by_role('button', name='Simpan stok').click()
    pg.get_by_text('Stok Strap Manik Pastel Pink Peach sekarang 12.').wait_for(timeout=6000)
    adj = rpc(mock, 'adjust_stock')
    rec('Simpan stok -> RPC adjust_stock +2 produksi + catatan', adj and adj[-1]['p_delta'] == 2 and adj[-1]['p_reason'] == 'produksi' and adj[-1]['p_note'] == 'Batch Desember', json.dumps(adj[-1:]))
    pg.get_by_role('button', name='Ubah stok').first.click()
    pg.get_by_label('Stok sekarang').fill('11')
    pg.get_by_role('radio', name='Produksi baru').click()
    pg.get_by_role('button', name='Simpan stok').click()
    rec('Kurangi stok dengan alasan Produksi baru -> ditolak dengan arahan', visible_text(pg, 'Produksi baru hanya untuk menambah stok'))
    pg.get_by_role('radio', name='Rusak atau hilang').click()
    pg.get_by_role('button', name='Simpan stok').click()
    pg.get_by_text('Stok Strap Manik Pastel Pink Peach sekarang 11.').wait_for(timeout=6000)
    rec('Kurangi 1 alasan Rusak -> tersimpan', rpc(mock, 'adjust_stock')[-1]['p_reason'] == 'rusak')

    pg.get_by_role('link', name='Riwayat stok Strap Manik Pastel').click()
    pg.wait_for_url('**/riwayat')
    pg.get_by_text('Pink Peach · Rusak atau hilang').wait_for(timeout=6000)
    rec('Riwayat stok: dua perubahan, alasan dan pelaku tercatat',
        visible_text(pg, 'Pink Peach · Produksi baru') and visible_text(pg, 'Batch Desember') and visible_text(pg, 'oleh Sari Pelanggan'))
    pg.screenshot(path=f'{OUT}/riwayat-stok.png')
    pg.get_by_role('button', name='Kembali').click()
    pg.wait_for_url(re.compile(r'.*/kelola/produk$'))
    pg.wait_for_timeout(300)

    # Tambah produk
    pg.goto(BASE + '/kelola/produk/baru', wait_until='networkidle')
    try:
        pg.get_by_role('button', name='Simpan produk').wait_for(timeout=6000)
    except Exception:
        pg.screenshot(path=f'{OUT}/DEBUG.png'); print(pg.url, pg.locator('body').inner_text()[:400]); raise
    pg.get_by_role('button', name='Simpan produk').click()
    rec('Simpan form kosong -> pesan per field',
        visible_text(pg, 'Isi nama produk, minimal 3 huruf.') and visible_text(pg, 'Tambahkan minimal satu foto') and visible_text(pg, 'Isi nama varian') and visible_text(pg, 'Isi harga dalam rupiah'))
    pg.get_by_role('textbox', name='Nama produk').fill('Gelang Makramé Hijau Daun')
    pg.get_by_role('radio', name='Gelang Makramé').click()
    with pg.expect_file_chooser() as fc:
        pg.get_by_role('button', name=re.compile('^Tambah foto')).click()
    fc.value.set_files(PHOTO)
    pg.get_by_role('img', name=re.compile('Foto 1 Gelang Makramé Hijau Daun')).wait_for(timeout=10000)
    up = [u for u in mock.uploads if u.startswith('product-images/')]
    rec('Unggah foto -> diperkecil dan masuk bucket product-images', len(up) == 1 and up[0].endswith('.jpg'), str(up))
    pg.get_by_role('textbox', name='Nama varian').fill('Hijau Daun')
    pg.get_by_role('textbox', name='Harga (Rp)').fill('35.000')
    rec('Harga: titik dibuang, pratinjau rupiah tampil', visible_text(pg, 'Tampil sebagai Rp 35.000'))
    pg.get_by_role('textbox', name='Stok awal').fill('4')
    pg.get_by_role('button', name='Tambah varian').click()
    pg.get_by_role('textbox', name='Nama varian').nth(1).fill('hijau daun')
    pg.get_by_role('textbox', name='Harga (Rp)').nth(1).fill('36000')
    pg.get_by_role('button', name='Simpan produk').click()
    rec('Nama varian kembar -> ditolak', visible_text(pg, 'Nama varian sudah dipakai di produk ini.'))
    pg.get_by_role('textbox', name='Nama varian').nth(1).fill('Krem')
    rec('Isian dibetulkan -> pesan ringkasan error hilang', pg.get_by_text('Ada isian yang perlu diperbaiki').count() == 0)
    pg.screenshot(path=f'{OUT}/form-produk.png', full_page=True)
    overflow(pg, 'Form produk')
    pg.get_by_role('button', name='Simpan produk').click()
    pg.wait_for_url('**/kelola/produk', timeout=8000)
    sp = rpc(mock, 'owner_save_product')[-1]['p']
    rec('Simpan produk -> RPC berisi foto, 2 varian, stok awal 4',
        sp['images'] == [u.split('/', 1)[1] for u in up] and [v['label'] for v in sp['variants']] == ['Hijau Daun', 'Krem'] and sp['variants'][0]['initial_stock'] == 4 and sp['variants'][0]['price'] == 35000,
        json.dumps(sp)[:200])
    pg.get_by_role('heading', name='Gelang Makramé Hijau Daun').wait_for(timeout=6000)
    rec('Produk baru muncul di daftar', True)

    # Ubah: nonaktifkan
    pg.get_by_role('link', name='Ubah produk Gelang Makramé Hijau Daun').click()
    pg.get_by_role('switch', name='Tampil di toko').wait_for(timeout=6000)
    rec('Form ubah: stok varian lama hanya dibaca, diarahkan ke Ubah stok', visible_text(pg, 'Stok sekarang 4'))
    pg.get_by_role('switch', name='Tampil di toko').click()
    pg.get_by_role('button', name='Simpan perubahan').click()
    pg.wait_for_url('**/kelola/produk', timeout=8000)
    pg.get_by_role('tab', name=re.compile(r'^Nonaktif \(4\)')).wait_for(timeout=6000)
    rec('Nonaktifkan produk -> hitungan Nonaktif jadi 4', True)

    # Kategori
    pg.goto(BASE + '/akun', wait_until='networkidle')
    pg.get_by_role('link', name=re.compile('^Kategori')).click()
    pg.wait_for_url('**/kelola/kategori')
    pg.get_by_role('button', name='Naikkan Gelang Kristal & Mutiara').wait_for(timeout=6000)
    pg.get_by_role('button', name='Naikkan Gelang Kristal & Mutiara').click()
    pg.get_by_text('Gelang Kristal & Mutiara dipindah ke urutan 1.').wait_for(timeout=6000)
    first = sorted(mock.categories, key=lambda c: c['sort_order'])[0]['name']
    rec('Naikkan kategori -> urutan tersimpan', first == 'Gelang Kristal & Mutiara', first)
    idx = [c['name'] for c in sorted(mock.categories, key=lambda c: c['sort_order'])].index('Gantungan Kunci Karakter')
    pg.get_by_role('button', name='Ubah', exact=True).nth(idx).click()
    rec('Kategori dipakai produk: tidak ada tombol hapus, ada penjelasan', visible_text(pg, 'Kategori ini dipakai 3 produk') and pg.get_by_role('button', name='Hapus kategori').count() == 0)
    pg.get_by_role('button', name='Batal').click()
    pg.get_by_role('button', name='Tambah kategori').click()
    pg.get_by_role('textbox', name='Nama kategori').fill('Anting Manik')
    pg.get_by_role('button', name='Simpan kategori').click()
    pg.get_by_text('Kategori Anting Manik tersimpan.').wait_for(timeout=6000)
    new = next((c for c in mock.categories if c['name'] == 'Anting Manik'), {})
    rec('Tambah kategori -> slug dan urutan terakhir', new.get('slug') == 'anting-manik' and new.get('sort_order') == 7, json.dumps(new))
    pg.screenshot(path=f'{OUT}/kelola-kategori.png')
    overflow(pg, 'Kelola kategori')

    # Halaman Tentang
    pg.goto(BASE + '/kelola/tentang', wait_until='networkidle')
    pg.get_by_role('textbox', name='Nomor WhatsApp').wait_for(timeout=6000)
    pg.get_by_role('textbox', name='Nomor WhatsApp').fill('12345')
    pg.get_by_role('button', name='Simpan dan lihat halaman').click()
    rec('WhatsApp salah -> pesan cara memperbaiki', visible_text(pg, 'Nomor diawali 08 atau +628'))
    pg.get_by_role('textbox', name='Nomor WhatsApp').fill('0812 3456 7890')
    pg.get_by_role('textbox', name='Instagram').fill('@mamaboen.crafts')
    pg.get_by_role('textbox', name='Kota workshop').fill('Bekasi')
    pg.get_by_role('button', name='Hapus langkah 3').click()
    rec('Hapus langkah -> tombol Tambah langkah tetap ada', pg.get_by_role('button', name='Tambah langkah').count() == 1)
    pg.screenshot(path=f'{OUT}/kelola-tentang.png')
    pg.get_by_role('button', name='Simpan dan lihat halaman').click()
    pg.wait_for_url('**/tentang', timeout=8000)
    pg.get_by_role('button', name=re.compile('Chat WhatsApp')).wait_for(timeout=6000)
    rec('Simpan Tentang -> kontak tampil, @ dibuang, spasi dibuang',
        mock.store['whatsapp'] == '081234567890' and mock.store['instagram'] == 'mamaboen.crafts' and len(mock.store['process_steps']) == 2
        and visible_text(pg, 'Workshop di Bekasi'), json.dumps({k: mock.store[k] for k in ('whatsapp', 'instagram', 'city')}))
    rec('Tentang: pemilik melihat tombol Ubah halaman', pg.get_by_role('button', name='Ubah halaman Tentang').count() == 1)

    # Showcase
    pg.goto(BASE + '/kelola/showcase', wait_until='networkidle')
    pg.get_by_role('button', name='Atur Desember 2026').wait_for(timeout=6000)
    rec('Showcase: bulan ini belum diatur -> penjelasan cadangan', visible_text(pg, 'beranda pelanggan menampilkan produk terbaru'))
    rec('Showcase: bulan depan bisa disiapkan', pg.get_by_role('button', name='Atur Januari 2027').count() == 1)
    pg.screenshot(path=f'{OUT}/kelola-showcase.png')
    pg.get_by_role('button', name='Atur Desember 2026').click()
    pg.get_by_role('button', name='Simpan showcase').wait_for(timeout=6000)
    pg.get_by_role('button', name='Simpan showcase').click()
    rec('Simpan tanpa tema -> pesan', visible_text(pg, 'Isi tema bulan ini'))
    pg.get_by_role('textbox', name='Tema bulan ini').fill('Kado akhir tahun')
    pg.get_by_role('textbox', name='Deskripsi singkat').fill('Gelang dan strap pilihan untuk tukar kado.')
    pg.get_by_role('button', name='Simpan showcase').click()
    rec('Simpan tanpa produk -> pesan', visible_text(pg, 'Pilih minimal satu produk'))
    pg.get_by_role('button', name='Tambah produk unggulan').click()
    pg.get_by_role('button', name='Pilih', exact=True).first.wait_for()
    rec('Pemilih produk: hanya 7 produk aktif ditawarkan', pg.get_by_role('button', name='Pilih', exact=True).count() == 7
        and pg.get_by_text(re.compile('^Gantungan Kunci')).count() == 0 and pg.get_by_text('Gelang Makramé Hijau Daun').count() == 0,
        str(pg.locator('[role=group][aria-label="Produk unggulan"] [role=button][aria-label=Pilih]').evaluate_all('els => els.map(e => e.parentElement.innerText.slice(0, 40))')))
    pg.get_by_role('searchbox', name='Cari produk untuk produk unggulan').fill('kristal')
    pg.wait_for_timeout(200)
    pg.get_by_role('button', name='Pilih', exact=True).first.click()
    pg.get_by_role('searchbox', name='Cari produk untuk produk unggulan').fill('daisy')
    pg.wait_for_timeout(200)
    pg.get_by_role('button', name='Pilih', exact=True).first.click()
    pg.get_by_role('button', name='Selesai memilih').click()
    pg.get_by_role('button', name='Naikkan Gelang Daisy Putih').click()
    pg.get_by_role('button', name='Tambah produk baru').click()
    pg.get_by_role('searchbox', name='Cari produk untuk produk baru').fill('strap')
    pg.wait_for_timeout(200)
    pg.get_by_role('button', name='Pilih', exact=True).first.click()
    pg.get_by_role('button', name='Selesai memilih').click()
    pg.screenshot(path=f'{OUT}/kelola-showcase-editor.png', full_page=True)
    overflow(pg, 'Editor showcase')
    pg.get_by_role('button', name='Simpan showcase').click()
    pg.wait_for_url(re.compile(r'.*/kelola/showcase$'), timeout=8000)
    pg.locator(':text("2 produk unggulan, 1 produk baru"):visible').first.wait_for(timeout=6000)
    ss = rpc(mock, 'owner_save_showcase')[-1]['p']
    names = {p['id']: p['name'] for p in mock.products}
    order = [names[i['product_id']] + ':' + i['kind'] for i in ss['items']]
    rec('Simpan showcase -> urutan pilihan tersimpan', ss['month'] == '2026-12' and order[0].startswith('Gelang Daisy Putih:featured') and order[-1].endswith(':new'), str(order))

    # Beranda pemilik
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.get_by_text('Kamu melihat toko seperti pelanggan melihatnya.').wait_for(timeout=6000)
    rec('Beranda pemilik: keterangan tampilan pelanggan', True)
    pg.goto(BASE + '/produk/strap-manik-pastel', wait_until='networkidle')
    pg.get_by_role('link', name='Ubah produk ini').wait_for(timeout=6000)
    rec('Detail produk (pemilik): tautan Ubah produk ini, tanpa tombol beli', pg.get_by_role('button', name=re.compile('Tambah ke keranjang')).count() == 0)

    # keyboard di panel
    pg.goto(BASE + '/kelola/produk', wait_until='networkidle')
    pg.get_by_role('heading', name='Strap Manik Pastel').wait_for(timeout=6000)
    seen = []
    for i in range(12):
        pg.keyboard.press('Tab')
        seen.append(pg.evaluate("""() => { const e = document.activeElement; const s = getComputedStyle(e);
          const box = e.tagName === 'INPUT' ? getComputedStyle(e.parentElement) : null;
          return [e.getAttribute('aria-label') || e.tagName, s.outlineStyle, s.outlineWidth, e.tagName, box ? box.borderTopWidth : null]; }"""))
    # Input: cincin fokus ada di wadah pill (garis 2px), bukan outline input.
    ok = all((x[1] == 'solid' and x[2] == '2px') or (x[3] == 'INPUT' and x[4] == '2px') for x in seen)
    rec('Panel: setiap kontrol punya cincin fokus terlihat', ok, json.dumps(seen[:6], ensure_ascii=False))
    showcases = mock.showcases
    ctx.close()

    # ===== Pelanggan melihat showcase
    guest = MockSupabase(showcases=showcases)
    ctx, pg = page(b, guest)
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.get_by_role('button', name='Lihat showcase').wait_for(timeout=6000)
    rec('Beranda: banner tema showcase bulan ini', visible_text(pg, 'Kado akhir tahun'))
    rec('Beranda: deret Produk unggulan dan Produk baru', pg.get_by_role('heading', name='Produk unggulan').count() == 1 and pg.get_by_role('heading', name='Produk baru').count() == 1)
    rec('Beranda: pita "Baru" hanya dari showcase', pg.get_by_text('Baru', exact=True).count() >= 1)
    rec('Beranda: Tentang tetap bisa dibuka dari beranda', pg.get_by_role('link', name=re.compile('^Tentang Mamaboen Crafts')).count() == 1)
    rec('Beranda: satu banner hijau saja', pg.get_by_role('button', name='Baca cerita toko').count() == 0)
    pg.screenshot(path=f'{OUT}/beranda-showcase.png')
    overflow(pg, 'Beranda dengan showcase')
    pg.get_by_role('button', name='Lihat showcase').click()
    pg.wait_for_url('**/showcase/2026-12')
    pg.get_by_text('Showcase bulan ini').wait_for(timeout=6000)
    rec('Halaman showcase: tema, deskripsi, 3 produk', pg.locator(':text("Gelang dan strap pilihan untuk tukar kado."):visible').count() >= 1 and pg.locator(CARD).count() == 3, str(pg.locator(CARD).count()))
    pg.screenshot(path=f'{OUT}/showcase-pelanggan.png')
    overflow(pg, 'Halaman showcase')
    pg.get_by_role('link', name='Lihat showcase bulan-bulan sebelumnya').click()
    pg.wait_for_url(re.compile(r'.*/showcase$'))
    pg.get_by_role('link', name=re.compile('Desember 2026, bulan ini')).wait_for(timeout=6000)
    rec('Arsip showcase: bulan ini tercantum', True)
    ctx.close()

    # Tanpa showcase -> cadangan produk terbaru
    guest = MockSupabase()
    ctx, pg = page(b, guest)
    pg.goto(BASE + '/', wait_until='networkidle')
    pg.get_by_role('button', name='Baca cerita toko').wait_for(timeout=6000)
    rec('Tanpa showcase: beranda menampilkan Produk terbaru (cadangan PRD P3)', pg.get_by_role('heading', name='Produk terbaru').count() == 1 and pg.get_by_text('Baru', exact=True).count() == 0)
    pg.goto(BASE + '/showcase/2026-12', wait_until='networkidle')
    pg.get_by_text('Belum ada showcase Desember 2026').wait_for(timeout=6000)
    rec('Showcase belum ada -> empty state dengan arah ke beranda', pg.get_by_role('button', name='Ke beranda').count() == 1)
    ctx.close()
    b.close()

for s, n, d in log:
    print(s, n, ('| ' + d) if d else '')
print('CONSOLE ERRORS:', len(errors))
for e in errors[:10]: print('  ', e[:300])
