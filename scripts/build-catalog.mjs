// Menyusun src/data/catalog.generated.ts dan supabase/seed.sql dari content/.
// Jalankan: node scripts/build-catalog.mjs
// Sumber: content/products.json (katalog dari foto) + content/harga-stok.json (isi sheet pemilik).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const products = JSON.parse(readFileSync('content/products.json', 'utf8'));
const prices = JSON.parse(readFileSync('content/harga-stok.json', 'utf8'));

const priceOf = (slug, label) => {
  const row = prices.varian.find((v) => v.produk === slug && v.varian === label);
  if (!row) throw new Error(`Harga/stok belum ada untuk ${slug} / ${label}`);
  return row;
};

// Produk dengan figur karakter pihak lain belum dipajang sampai pemilik memutuskan.
const items = products.produk.map((p) => ({
  slug: p.slug,
  name: p.nama,
  category: p.kategori,
  material: p.bahan,
  description: p.deskripsi,
  isActive: !p.perlu_cek_hak_cipta,
  needsRightsCheck: p.perlu_cek_hak_cipta,
  variants: p.varian.map((v) => {
    const row = priceOf(p.slug, v.label);
    return { label: v.label, price: row.harga, stock: row.stok };
  }),
}));

// ---------- catalog.generated.ts (data lokal untuk review komponen di dev; hanya produk aktif agar foto yang ditarik tidak ikut terbawa)
const activeItems = items.filter((p) => p.isActive);
const hiddenCount = items.length - activeItems.length;
const ts = `// DIBUAT OTOMATIS oleh scripts/build-catalog.mjs. Jangan diedit manual.
import type { Catalog } from './types';

export const catalog: Catalog = {
  categories: ${JSON.stringify(products.kategori.map((c) => ({ slug: c.slug, name: c.nama, description: c.deskripsi })), null, 2)},
  hiddenCount: ${hiddenCount},
  products: [
${activeItems
  .map(
    (p) => `    {
      slug: ${JSON.stringify(p.slug)},
      name: ${JSON.stringify(p.name)},
      category: ${JSON.stringify(p.category)},
      material: ${JSON.stringify(p.material)},
      description: ${JSON.stringify(p.description)},
      isActive: ${p.isActive},
      needsRightsCheck: ${p.needsRightsCheck},
      cardImage: require('../../assets/content/${p.slug}-card.jpg'),
      detailImage: require('../../assets/content/${p.slug}-detail.jpg'),
      variants: ${JSON.stringify(p.variants)},
    }`,
  )
  .join(',\n')},
  ],
};
`;
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/catalog.generated.ts', ts);

// ---------- supabase/seed.sql
const q = (s) => (s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`);
let sql = `-- DIBUAT OTOMATIS oleh scripts/build-catalog.mjs dari content/. Jangan diedit manual.
-- Foto diunggah terpisah ke bucket product-images dengan path <slug>/detail.jpg dan <slug>/card.jpg.

insert into public.categories (slug, name, description, sort_order) values
${products.kategori.map((c, i) => `  (${q(c.slug)}, ${q(c.nama)}, ${q(c.deskripsi)}, ${i + 1})`).join(',\n')}
on conflict (slug) do update set name = excluded.name, description = excluded.description, sort_order = excluded.sort_order;
`;
for (const p of items) {
  sql += `
with prod as (
  insert into public.products (slug, category_id, name, material, description, is_active, needs_rights_check)
  select ${q(p.slug)}, c.id, ${q(p.name)}, ${q(p.material)}, ${q(p.description)}, ${p.isActive}, ${p.needsRightsCheck}
  from public.categories c where c.slug = ${q(p.category)}
  on conflict (slug) do update set name = excluded.name, material = excluded.material, description = excluded.description
  returning id
), img as (
  insert into public.product_images (product_id, path, sort_order)
  select id, ${q(`${p.slug}/detail.jpg`)}, 0 from prod
  on conflict (product_id, path) do nothing
)
insert into public.product_variants (product_id, label, price, stock, sort_order)
select prod.id, v.label, v.price, v.stock, v.sort_order from prod,
  (values ${p.variants.map((v, i) => `(${q(v.label)}, ${v.price}, ${v.stock}, ${i})`).join(', ')}) as v(label, price, stock, sort_order)
on conflict (product_id, label) do update set price = excluded.price;
`;
}
sql += `
insert into public.store_profile (id) values (true) on conflict (id) do nothing;

insert into public.shipping_rates (zone, courier, service, price, eta_days, is_active) values
  ('Jabodetabek', 'JNE', 'REG', 12000, '1-2 hari', true),
  ('Pulau Jawa', 'JNE', 'REG', 18000, '2-3 hari', true),
  ('Luar Jawa', 'JNE', 'REG', 32000, '3-5 hari', true)
on conflict (zone, courier, service) do nothing;
`;
mkdirSync('supabase', { recursive: true });
writeFileSync('supabase/seed.sql', sql);
console.log(`${items.length} produk, ${items.reduce((n, p) => n + p.variants.length, 0)} varian`);
