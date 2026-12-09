// Uji migrasi + seed + alur pesanan di PGlite dengan stub skema auth/storage Supabase.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const root = process.argv[2];
const db = new PGlite();
const ok = (m) => console.log('PASS', m);
const fail = (m) => { console.log('FAIL', m); process.exitCode = 1; };

await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated;
`);
for (const f of ['20261209000000_init.sql', '20261209010000_harden_function_grants.sql', '20261209020000_owner_panel.sql']) {
  await db.exec(readFileSync(`${root}/supabase/migrations/${f}`, 'utf8'));
}
ok('migrasi berjalan');
await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage on all sequences in schema public to authenticated;`);
await db.exec(readFileSync(`${root}/supabase/seed.sql`, 'utf8'));
const c = (await db.query(`select (select count(*) from products)::int p, (select count(*) from product_variants)::int v, (select count(*) from products where not is_active)::int hidden`)).rows[0];
c.p === 10 && c.v === 31 && c.hidden === 3 ? ok(`seed: ${c.p} produk, ${c.v} varian, ${c.hidden} disembunyikan`) : fail(JSON.stringify(c));

const OWNER = '00000000-0000-0000-0000-00000000000a';
const A = '00000000-0000-0000-0000-00000000000b';
const B = '00000000-0000-0000-0000-00000000000c';
await db.exec(`insert into auth.users (id) values ('${OWNER}'), ('${A}'), ('${B}');
update profiles set role = 'owner' where id = '${OWNER}';
insert into shipping_rates (zone, courier, service, price) values ('Jabodetabek', 'JNE', 'REG', 12000);`);

const as = async (uid, sql, params) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.sub', '${uid ?? ''}', false);`);
  try { return await db.query(sql, params); } finally { await db.exec(`reset role;`); }
};
const expectErr = async (label, uid, sql, re) => {
  try { await as(uid, sql); fail(`${label}: tidak error`); }
  catch (e) { re.test(e.message) ? ok(`${label}: ${e.message}`) : fail(`${label}: ${e.message}`); }
};

// RLS: tamu tidak melihat produk yang disembunyikan
await db.exec(`set role anon; select set_config('request.jwt.sub', '', false);`);
const anonCount = (await db.query(`select count(*)::int n from products`)).rows[0].n; await db.exec('reset role');
anonCount === 7 ? ok('tamu melihat 7 produk aktif') : fail(`tamu melihat ${anonCount}`);

await expectErr('pelanggan tidak bisa jadi owner', A, `update profiles set role='owner' where id='${A}'`, /role hanya/);

// Stok terakhir: varian dengan stok 1
const v = (await db.query(`select v.id from product_variants v join products p on p.id=v.product_id where p.slug='gelang-bunga-pastel' and v.label='Biru Putih'`)).rows[0].id;
const rate = (await db.query(`select id from shipping_rates limit 1`)).rows[0].id;
for (const u of [A, B]) {
  await as(u, `insert into addresses (user_id, recipient, phone, street, city, postal_code, is_default) values ('${u}','Penerima','0812','Jl. Contoh 1','Bekasi','17111',true)`);
  await as(u, `insert into cart_items (user_id, variant_id, quantity) values ('${u}','${v}',1)`);
}
const addr = async (u) => (await as(u, `select id from addresses where user_id='${u}'`)).rows[0].id;
const o1 = (await as(A, `select * from place_order('${await addr(A)}','${rate}')`)).rows[0];
o1.total === 49999 + 12000 && o1.status === 'menunggu_pembayaran' ? ok(`pesanan A ${o1.order_number} total ${o1.total}`) : fail(JSON.stringify(o1));
await expectErr('pembeli kedua stok terakhir ditolak', B, `select * from place_order('${await addr(B)}','${rate}')`, /stok .* tinggal 0/);

// B tidak bisa melihat pesanan A
const seen = (await as(B, `select count(*)::int n from orders`)).rows[0].n;
seen === 0 ? ok('pelanggan lain tidak melihat pesanan A') : fail(`B melihat ${seen}`);

await expectErr('pelanggan tidak bisa konfirmasi bayar', A, `select review_payment('${o1.id}', true)`, /khusus pemilik/);
await as(A, `select submit_payment_proof('${o1.id}', '${A}/${o1.id}.jpg')`);
await expectErr('tolak tanpa alasan', OWNER, `select review_payment('${o1.id}', false, '')`, /alasan/);
await as(OWNER, `select review_payment('${o1.id}', true)`);
const sv = (await db.query(`select stock, reserved from product_variants where id='${v}'`)).rows[0];
sv.stock === 0 && sv.reserved === 0 ? ok('stok terpotong setelah dibayar (0/0)') : fail(JSON.stringify(sv));
await as(OWNER, `select advance_order('${o1.id}')`); // dibayar -> diproses
await expectErr('resi wajib', OWNER, `select advance_order('${o1.id}', '')`, /resi wajib/);
await as(OWNER, `select advance_order('${o1.id}', 'JNE123')`);
await as(A, `select confirm_received('${o1.id}')`);
const hist = (await db.query(`select string_agg(to_status::text, '>' order by id) h from order_status_history where order_id='${o1.id}'`)).rows[0].h;
hist === 'menunggu_pembayaran>menunggu_konfirmasi>dibayar>diproses>dikirim>selesai' ? ok(`riwayat: ${hist}`) : fail(hist);
const sales = (await as(OWNER, `select sum(line_total)::int s from sales_lines`)).rows[0].s;
sales === 49999 ? ok(`dashboard menghitung penjualan ${sales}`) : fail(`sales ${sales}`);

// Kedaluwarsa melepas stok
const v2 = (await db.query(`select v.id from product_variants v join products p on p.id=v.product_id where p.slug='gelang-daisy-putih' and v.label='Putih Pink'`)).rows[0].id;
await as(B, `delete from cart_items where user_id='${B}'`);
await as(B, `insert into cart_items (user_id, variant_id, quantity) values ('${B}','${v2}',2)`);
const o2 = (await as(B, `select * from place_order('${await addr(B)}','${rate}')`)).rows[0];
await db.exec(`update orders set pay_before = now() - interval '1 minute' where id='${o2.id}'`);
const n = (await db.query(`select expire_unpaid_orders() n`)).rows[0].n;
const r2 = (await db.query(`select reserved from product_variants where id='${v2}'`)).rows[0].reserved;
n === 1 && r2 === 0 ? ok('pesanan kedaluwarsa dibatalkan, stok dilepas') : fail(`expire ${n} reserved ${r2}`);
await expectErr('pelanggan tidak bisa jalankan expire', B, `select expire_unpaid_orders()`, /permission denied/);
await expectErr('stok tidak boleh minus', OWNER, `select adjust_stock('${v}', -1, 'koreksi')`, /check constraint|violates/);

// ===== Fase 2: panel pemilik =====
const cat = (await db.query(`select id from categories where slug='gelang-makrame'`)).rows[0].id;
const newProduct = (extra = {}) => JSON.stringify({
  name: 'Gelang Makramé Hijau', category_id: cat, material: 'Tali katun', description: 'Uji',
  images: ['x/1.jpg', 'x/2.jpg'], variants: [{ label: 'Hijau', price: 30000, initial_stock: 5 }, { label: 'Krem', price: 32000 }], ...extra,
});
await expectErr('pelanggan tidak bisa simpan produk', A, `select owner_save_product('${newProduct()}'::jsonb)`, /khusus pemilik/);
const pid = (await as(OWNER, `select owner_save_product('${newProduct()}'::jsonb) id`)).rows[0].id;
const np = (await db.query(`select slug, (select count(*)::int from product_images where product_id=p.id) imgs,
  (select string_agg(label||':'||stock, ',' order by sort_order) from product_variants where product_id=p.id) vs,
  (select count(*)::int from stock_movements m join product_variants v on v.id=m.variant_id where v.product_id=p.id and m.reason='produksi') mv
  from products p where id='${pid}'`)).rows[0];
np.slug === 'gelang-makrame-hijau' && np.imgs === 2 && np.vs === 'Hijau:5,Krem:0' && np.mv === 1
  ? ok(`produk baru: ${np.slug}, ${np.vs}, stok awal tercatat`) : fail(JSON.stringify(np));
const pid2 = (await as(OWNER, `select owner_save_product('${newProduct()}'::jsonb) id`)).rows[0].id;
const s2 = (await db.query(`select slug from products where id='${pid2}'`)).rows[0].slug;
s2 === 'gelang-makrame-hijau-2' ? ok('slug kembar diberi akhiran -2') : fail(s2);

// Edit: tukar nama dua varian, hapus satu foto, ubah harga
const vv = (await db.query(`select id, label from product_variants where product_id='${pid}' order by sort_order`)).rows;
const edit = JSON.stringify({ id: pid, name: 'Gelang Makramé Hijau', category_id: cat, is_active: false, images: ['x/2.jpg'],
  variants: [{ id: vv[0].id, label: 'Krem', price: 31000 }, { id: vv[1].id, label: 'Hijau', price: 33000 }] });
await as(OWNER, `select owner_save_product('${edit}'::jsonb)`);
const e1 = (await db.query(`select is_active, (select string_agg(label||':'||price, ',' order by sort_order) from product_variants where product_id=p.id) vs,
  (select string_agg(path, ',') from product_images where product_id=p.id) im from products p where id='${pid}'`)).rows[0];
e1.vs === 'Krem:31000,Hijau:33000' && e1.im === 'x/2.jpg' && e1.is_active === false ? ok(`edit produk: ${e1.vs}, foto ${e1.im}, nonaktif`) : fail(JSON.stringify(e1));
await expectErr('produk tanpa varian ditolak', OWNER, `select owner_save_product('${JSON.stringify({ id: pid, name: 'X', category_id: cat, variants: [] })}'::jsonb)`, /minimal satu varian/);
await expectErr('harga 0 ditolak', OWNER, `select owner_save_product('${newProduct({ variants: [{ label: 'A', price: 0 }] })}'::jsonb)`, /harus lebih dari 0/);
await expectErr('foto lebih dari 6 ditolak', OWNER, `select owner_save_product('${newProduct({ images: ['1','2','3','4','5','6','7'] })}'::jsonb)`, /maksimal 6/);

// Stok cepat + riwayat
await as(OWNER, `select adjust_stock('${vv[1].id}', 4, 'produksi', 'Batch Desember')`);
await as(OWNER, `select adjust_stock('${vv[1].id}', -1, 'rusak')`);
const st = (await db.query(`select stock from product_variants where id='${vv[1].id}'`)).rows[0].stock;
st === 3 ? ok('stok cepat +4 lalu -1 rusak = 3') : fail(`stok ${st}`);

// Showcase
const prods = (await db.query(`select id from products where is_active order by slug limit 3`)).rows.map((r) => r.id);
const sc = (items) => JSON.stringify({ month: '2026-12', theme: 'Kado akhir tahun', description: 'Pilihan Desember', items });
await expectErr('pelanggan tidak bisa atur showcase', A, `select owner_save_showcase('${sc([])}'::jsonb)`, /khusus pemilik/);
await as(OWNER, `select owner_save_showcase('${sc([{ product_id: prods[1], kind: 'featured' }, { product_id: prods[0], kind: 'featured' }, { product_id: prods[2], kind: 'new' }])}'::jsonb)`);
await as(OWNER, `select owner_save_showcase('${sc([{ product_id: prods[0], kind: 'featured' }, { product_id: prods[2], kind: 'new' }])}'::jsonb)`);
const items = (await db.query(`select string_agg(kind::text||sort_order, ',' order by kind, sort_order) s, count(distinct showcase_id)::int n from showcase_items`)).rows[0];
items.s === 'featured0,new0' && items.n === 1 ? ok('showcase disimpan ulang: item diganti, satu showcase per bulan') : fail(JSON.stringify(items));
await expectErr('bulan salah format ditolak', OWNER, `select owner_save_showcase('${JSON.stringify({ month: '2026-13', theme: 'x' })}'::jsonb)`, /check constraint|violates/);

// Hapus produk
await as(OWNER, `select owner_delete_product('${pid2}')`);
const gone = (await db.query(`select count(*)::int n from products where id='${pid2}'`)).rows[0].n;
gone === 0 ? ok('produk dihapus') : fail('produk masih ada');
await expectErr('pelanggan tidak bisa hapus produk', A, `select owner_delete_product('${pid}')`, /khusus pemilik/);
