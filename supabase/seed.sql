-- DIBUAT OTOMATIS oleh scripts/build-catalog.mjs dari content/. Jangan diedit manual.
-- Foto diunggah terpisah ke bucket product-images dengan path <slug>/detail.jpg dan <slug>/card.jpg.

insert into public.categories (slug, name, description, sort_order) values
  ('gelang-bunga-manik', 'Gelang Bunga Manik', 'Bunga dari manik biji, dirangkai satu per satu, dengan rantai penyambung.', 1),
  ('gelang-kristal-mutiara', 'Gelang Kristal & Mutiara', 'Manik kristal, mutiara, dan batu, dengan kait dan rantai penyambung.', 2),
  ('gelang-makrame', 'Gelang Makramé', 'Tali disimpul motif bunga, dengan kait putar.', 3),
  ('bag-charm-pita', 'Bag Charm Pita', 'Pita simpul dengan manik dan rumbai untuk tas.', 4),
  ('gantungan-kunci', 'Gantungan Kunci Karakter', 'Figur kecil dan simpul tali pada ring warna-warni.', 5),
  ('strap-hp-lanyard', 'Strap HP & Lanyard', 'Tali gantung HP dan lanyard dari manik dan rajutan.', 6)
on conflict (slug) do update set name = excluded.name, description = excluded.description, sort_order = excluded.sort_order;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'strap-manik-pastel', c.id, 'Strap Manik Pastel', 'Manik kaca retak, mutiara sintetis, batu chip, charm kupu-kupu dan bunga; kait lobster', 'Strap manik dengan kait lobster, bisa digantung di HP atau tas. Tiap untai dirangkai dengan campuran mutiara, batu chip, dan charm kecil.', true, false
  from public.categories c where c.slug = 'strap-hp-lanyard'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'strap-manik-pastel/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Pink Peach', 25000, 10, 0), ('Lavender Mutiara', 25000, 10, 1)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gelang-kristal-mutiara-air-tawar', c.id, 'Gelang Kristal & Mutiara', 'Manik kristal faceted, mutiara air tawar, rantai penyambung, kait lobster', 'Gelang kristal faceted dengan dua butir mutiara di tengah. Rantai penyambung membuat ukurannya bisa disesuaikan.', true, false
  from public.categories c where c.slug = 'gelang-kristal-mutiara'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gelang-kristal-mutiara-air-tawar/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Kuning Jingga', 59999, 10, 0), ('Biru Bening', 49999, 10, 1)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gelang-bunga-jingga-hijau', c.id, 'Gelang Bunga Jingga Hijau', 'Manik biji (seed bead), manik kristal, rantai penyambung, kait lobster', 'Rangkaian bunga manik biji warna jingga dan hijau, ujung rantai diberi bunga kecil.', true, false
  from public.categories c where c.slug = 'gelang-bunga-manik'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gelang-bunga-jingga-hijau/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Jingga Hijau Tua', 49999, 5, 0), ('Jingga Kuning', 49999, 6, 1), ('Jingga Tengah Hitam', 49999, 2, 2), ('Hijau Mutiara', 49999, 5, 3), ('Hijau Krem', 49999, 1, 4)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gelang-daisy-putih', c.id, 'Gelang Daisy Putih', 'Manik biji, manik emas kecil, rantai penyambung, kait lobster', 'Bunga daisy putih yang dirangkai berselang dengan manik hijau. Ringan untuk dipakai sehari-hari.', true, false
  from public.categories c where c.slug = 'gelang-bunga-manik'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gelang-daisy-putih/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Putih Pink', 49999, 10, 0), ('Bening Emas', 49999, 10, 1), ('Putih Kuning', 49999, 5, 2)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gelang-bunga-kristal', c.id, 'Gelang Bunga Kristal', 'Manik kristal faceted, manik biji, manik emas, rantai penyambung emas', 'Bunga dari manik kristal faceted yang memantulkan cahaya, dengan tengah manik emas.', true, false
  from public.categories c where c.slug = 'gelang-bunga-manik'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gelang-bunga-kristal/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Lavender Peach', 49999, 5, 0), ('Biru Bening', 49999, 8, 1), ('Merah Putih', 49999, 1, 2), ('Hitam Peach', 49999, 2, 3)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gelang-bunga-merah', c.id, 'Gelang Bunga Merah', 'Manik kristal, manik biji, mutiara sintetis, rantai penyambung, kait lobster', 'Seri bunga merah dengan paduan putih, bening, krem, atau mutiara. Beberapa model diberi charm di ujung rantai.', true, false
  from public.categories c where c.slug = 'gelang-bunga-manik'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gelang-bunga-merah/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Merah Putih', 49999, 1, 0), ('Merah Bening Rapat', 49999, 10, 1), ('Merah Bening Spiral', 49999, 5, 2), ('Merah Krem', 49999, 2, 3), ('Merah Mutiara', 49999, 2, 4)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gelang-bunga-pastel', c.id, 'Gelang Bunga Pastel', 'Manik biji, manik kristal kecil, manik emas, rantai penyambung', 'Bunga manik biji warna pastel yang dirangkai berselang dengan manik kristal kecil.', true, false
  from public.categories c where c.slug = 'gelang-bunga-manik'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gelang-bunga-pastel/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Biru Putih', 49999, 1, 0), ('Pink Biru', 49999, 1, 1), ('Bening Emas', 49999, 1, 2), ('Lilac Pink', 49999, 2, 3)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gantungan-kunci-biru-bintang', c.id, 'Gantungan Kunci Biru Bintang', 'Ring kunci warna, lonceng, charm bintang, figur resin, tali lilin simpul, manik kristal', 'Gantungan kunci biru dengan lonceng kecil, charm bintang, dan figur resin di ujung tali simpul.', false, true
  from public.categories c where c.slug = 'gantungan-kunci'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gantungan-kunci-biru-bintang/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Model A', 65000, 5, 0), ('Model B', 65000, 5, 1)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gantungan-kunci-cokelat-jingga', c.id, 'Gantungan Kunci Cokelat Jingga', 'Ring kunci warna, tali lilin simpul, charm resin dan akrilik, manik', 'Gantungan kunci nuansa cokelat dan jingga dengan charm resin, simpul tali, dan manik bulat.', false, true
  from public.categories c where c.slug = 'gantungan-kunci'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gantungan-kunci-cokelat-jingga/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Model Keranjang Roti', 65000, 5, 0), ('Model Pita Jingga', 65000, 5, 1)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select 'gantungan-kunci-pink-lilac', c.id, 'Gantungan Kunci Pink Lilac', 'Ring kunci warna, tali lilin simpul, figur resin, manik AB, manik hati', 'Gantungan kunci pink dan lilac dengan figur resin berkilau dan manik hati di ujung tali.', false, true
  from public.categories c where c.slug = 'gantungan-kunci'
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, 'gantungan-kunci-pink-lilac/detail.jpg', 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ('Model Capit Lilac', 65000, 5, 0), ('Model Awan Pink', 65000, 5, 1)) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;

insert into public.store_profile (id) values (true) on conflict (id) do nothing;

insert into public.shipping_rates (zone, courier, service, price, eta_days, is_active) values
  ('Jabodetabek', 'JNE', 'REG', 12000, '1-2 hari', true),
  ('Pulau Jawa', 'JNE', 'REG', 18000, '2-3 hari', true),
  ('Luar Jawa', 'JNE', 'REG', 32000, '3-5 hari', true)
on conflict (zone, courier, service) do nothing;
