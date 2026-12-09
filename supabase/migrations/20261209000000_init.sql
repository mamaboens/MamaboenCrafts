-- Mamaboen Crafts: skema awal (PRD bagian "Model data dan aturan akses").
-- Harga & ongkir dalam rupiah (integer). Stok tidak boleh negatif.


-- =====================================================================
-- Tipe
-- =====================================================================
create type public.user_role as enum ('customer', 'owner');
create type public.order_status as enum (
  'menunggu_pembayaran',
  'menunggu_konfirmasi',
  'dibayar',
  'diproses',
  'dikirim',
  'selesai',
  'dibatalkan'
);
create type public.showcase_kind as enum ('featured', 'new');
create type public.stock_reason as enum ('produksi', 'koreksi', 'rusak', 'pesanan', 'pembatalan');

-- =====================================================================
-- Profil & alamat
-- =====================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  whatsapp text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recipient text not null,
  phone text not null,
  street text not null,
  city text not null,
  postal_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index addresses_one_default on public.addresses (user_id) where is_default;

-- =====================================================================
-- Toko, katalog, showcase
-- =====================================================================
create table public.store_profile (
  id boolean primary key default true check (id),
  headline text,
  story text,
  process_steps jsonb not null default '[]'::jsonb,
  whatsapp text,
  instagram text,
  city text,
  bank_name text,
  bank_account_name text,
  bank_account_number text,
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  cover_path text,
  sort_order int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  material text not null default '',
  description text not null default '',
  low_stock_threshold int not null default 3 check (low_stock_threshold >= 0),
  is_active boolean not null default true,
  needs_rights_check boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category on public.products (category_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null,
  sort_order int not null default 0,
  unique (product_id, path)
);

-- Harga per varian: sheet pemilik menunjukkan varian satu produk bisa berbeda harga.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  label text not null,
  price int not null check (price > 0),
  stock int not null default 0 check (stock >= 0),
  reserved int not null default 0 check (reserved >= 0 and reserved <= stock),
  sku text,
  sort_order int not null default 0,
  unique (product_id, label)
);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  delta int not null check (delta <> 0),
  reason public.stock_reason not null,
  order_id uuid,
  note text,
  actor uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.showcases (
  id uuid primary key default gen_random_uuid(),
  month text not null unique check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  theme text not null,
  description text,
  banner_path text,
  created_at timestamptz not null default now()
);

create table public.showcase_items (
  showcase_id uuid not null references public.showcases (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  kind public.showcase_kind not null,
  sort_order int not null default 0,
  primary key (showcase_id, product_id, kind)
);

-- =====================================================================
-- Keranjang, ongkir, pesanan
-- =====================================================================
create table public.cart_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity int not null check (quantity between 1 and 99),
  updated_at timestamptz not null default now(),
  primary key (user_id, variant_id)
);

create table public.shipping_rates (
  id uuid primary key default gen_random_uuid(),
  zone text not null,
  courier text not null,
  service text not null,
  price int not null check (price >= 0),
  eta_days text,
  is_active boolean not null default true,
  unique (zone, courier, service)
);

create sequence public.order_number_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique
    default 'MB-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0'),
  customer_id uuid not null references auth.users (id) on delete restrict,
  status public.order_status not null default 'menunggu_pembayaran',
  ship_recipient text not null,
  ship_phone text not null,
  ship_street text not null,
  ship_city text not null,
  ship_postal_code text not null,
  shipping_rate_id uuid references public.shipping_rates (id),
  courier text not null,
  courier_service text not null,
  tracking_number text,
  note text,
  subtotal int not null check (subtotal >= 0),
  shipping_cost int not null check (shipping_cost >= 0),
  total int generated always as (subtotal + shipping_cost) stored,
  payment_proof_path text,
  reject_reason text,
  pay_before timestamptz not null default now() + interval '24 hours',
  paid_at timestamptz,
  shipped_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_customer on public.orders (customer_id, created_at desc);
create index orders_status on public.orders (status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  variant_label text not null,
  unit_price int not null check (unit_price > 0),
  quantity int not null check (quantity > 0)
);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  note text,
  actor uuid,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Fungsi bantu
-- =====================================================================
create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner');
$$;

-- Profil otomatis untuk setiap akun baru. Role selalu customer; owner dinaikkan manual.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Pelanggan tidak boleh mengubah role sendiri.
-- security invoker: current_user harus peran pemanggil (authenticated/anon), bukan pemilik fungsi.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql security invoker set search_path = public
as $$
begin
  -- Admin (SQL editor / service role) boleh; pengguna aplikasi hanya jika pemilik.
  if new.role is distinct from old.role
     and current_user in ('authenticated', 'anon')
     and not public.is_owner() then
    raise exception 'role hanya bisa diubah oleh pemilik toko';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- Catat setiap perubahan status pesanan.
create or replace function public.log_order_status()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, from_status, to_status, actor)
    values (new.id, null, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, note, actor)
    values (new.id, old.status, new.status, new.reject_reason, auth.uid());
  end if;
  return new;
end;
$$;
create trigger orders_log_status
  after insert or update of status on public.orders
  for each row execute function public.log_order_status();

-- =====================================================================
-- Fungsi bisnis (dipanggil dari aplikasi lewat rpc)
-- =====================================================================

-- Checkout: kunci stok untuk semua item keranjang dalam satu transaksi.
create or replace function public.place_order(
  p_address_id uuid,
  p_shipping_rate_id uuid,
  p_note text default null
)
returns public.orders
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_addr public.addresses;
  v_rate public.shipping_rates;
  v_order public.orders;
  v_subtotal int := 0;
  r record;
begin
  if v_uid is null then raise exception 'perlu login'; end if;

  select * into v_addr from public.addresses where id = p_address_id and user_id = v_uid;
  if not found then raise exception 'alamat tidak ditemukan'; end if;

  select * into v_rate from public.shipping_rates where id = p_shipping_rate_id and is_active;
  if not found then raise exception 'layanan kirim tidak tersedia'; end if;

  if not exists (select 1 from public.cart_items where user_id = v_uid) then
    raise exception 'keranjang kosong';
  end if;

  -- Kunci baris varian dengan urutan tetap agar dua checkout bersamaan tidak deadlock.
  for r in
    select c.variant_id, c.quantity, v.price, v.stock, v.reserved, v.label, p.name, p.is_active
    from public.cart_items c
    join public.product_variants v on v.id = c.variant_id
    join public.products p on p.id = v.product_id
    where c.user_id = v_uid
    order by c.variant_id
    for update of v
  loop
    if not r.is_active then
      raise exception 'produk % tidak lagi dijual', r.name;
    end if;
    if r.stock - r.reserved < r.quantity then
      raise exception 'stok % (%) tinggal %', r.name, r.label, r.stock - r.reserved;
    end if;
    v_subtotal := v_subtotal + r.price * r.quantity;
  end loop;

  insert into public.orders (
    customer_id, ship_recipient, ship_phone, ship_street, ship_city, ship_postal_code,
    shipping_rate_id, courier, courier_service, note, subtotal, shipping_cost
  ) values (
    v_uid, v_addr.recipient, v_addr.phone, v_addr.street, v_addr.city, v_addr.postal_code,
    v_rate.id, v_rate.courier, v_rate.service, p_note, v_subtotal, v_rate.price
  ) returning * into v_order;

  insert into public.order_items (order_id, variant_id, product_name, variant_label, unit_price, quantity)
  select v_order.id, c.variant_id, p.name, v.label, v.price, c.quantity
  from public.cart_items c
  join public.product_variants v on v.id = c.variant_id
  join public.products p on p.id = v.product_id
  where c.user_id = v_uid;

  update public.product_variants v
  set reserved = v.reserved + c.quantity
  from public.cart_items c
  where c.user_id = v_uid and c.variant_id = v.id;

  delete from public.cart_items where user_id = v_uid;

  return v_order;
end;
$$;

-- Lepas stok yang dikunci (batal atau kedaluwarsa).
create or replace function public.release_reserved(p_order_id uuid)
returns void
language sql security definer set search_path = public
as $$
  update public.product_variants v
  set reserved = greatest(v.reserved - i.quantity, 0)
  from public.order_items i
  where i.order_id = p_order_id and i.variant_id = v.id;
$$;
revoke execute on function public.release_reserved(uuid) from public, anon, authenticated;

-- Pelanggan mengunggah bukti transfer.
create or replace function public.submit_payment_proof(p_order_id uuid, p_path text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.orders
  set payment_proof_path = p_path, status = 'menunggu_konfirmasi', reject_reason = null
  where id = p_order_id and customer_id = auth.uid()
    and status = 'menunggu_pembayaran' and pay_before > now();
  if not found then raise exception 'pesanan tidak bisa menerima bukti transfer'; end if;
end;
$$;

-- Pelanggan membatalkan sebelum dibayar.
create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.orders set status = 'dibatalkan'
  where id = p_order_id and customer_id = auth.uid()
    and status in ('menunggu_pembayaran', 'menunggu_konfirmasi');
  if not found then raise exception 'pesanan tidak bisa dibatalkan'; end if;
  perform public.release_reserved(p_order_id);
end;
$$;

-- Pelanggan menandai pesanan diterima.
create or replace function public.confirm_received(p_order_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.orders set status = 'selesai', completed_at = now()
  where id = p_order_id and customer_id = auth.uid() and status = 'dikirim';
  if not found then raise exception 'pesanan belum dikirim'; end if;
end;
$$;

-- Pemilik: konfirmasi atau tolak pembayaran. Konfirmasi memotong stok sebenarnya.
create or replace function public.review_payment(p_order_id uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_owner() then raise exception 'khusus pemilik toko'; end if;

  if p_approve then
    update public.orders set status = 'dibayar', paid_at = now()
    where id = p_order_id and status = 'menunggu_konfirmasi';
    if not found then raise exception 'pesanan tidak menunggu konfirmasi'; end if;

    update public.product_variants v
    set stock = v.stock - i.quantity, reserved = greatest(v.reserved - i.quantity, 0)
    from public.order_items i
    where i.order_id = p_order_id and i.variant_id = v.id;

    insert into public.stock_movements (variant_id, delta, reason, order_id, actor)
    select i.variant_id, -i.quantity, 'pesanan', p_order_id, auth.uid()
    from public.order_items i where i.order_id = p_order_id and i.variant_id is not null;
  else
    if coalesce(trim(p_reason), '') = '' then raise exception 'alasan penolakan wajib diisi'; end if;
    update public.orders
    set status = 'menunggu_pembayaran', reject_reason = p_reason,
        pay_before = greatest(pay_before, now() + interval '24 hours')
    where id = p_order_id and status = 'menunggu_konfirmasi';
    if not found then raise exception 'pesanan tidak menunggu konfirmasi'; end if;
  end if;
end;
$$;

-- Pemilik: proses dan kirim.
create or replace function public.advance_order(p_order_id uuid, p_tracking_number text default null)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_status public.order_status;
begin
  if not public.is_owner() then raise exception 'khusus pemilik toko'; end if;
  select status into v_status from public.orders where id = p_order_id for update;
  if v_status = 'dibayar' then
    update public.orders set status = 'diproses' where id = p_order_id;
  elsif v_status = 'diproses' then
    if coalesce(trim(p_tracking_number), '') = '' then raise exception 'nomor resi wajib diisi'; end if;
    update public.orders set status = 'dikirim', tracking_number = p_tracking_number, shipped_at = now()
    where id = p_order_id;
  elsif v_status = 'dikirim' then
    update public.orders set status = 'selesai', completed_at = now() where id = p_order_id;
  else
    raise exception 'status % tidak bisa dilanjutkan', v_status;
  end if;
end;
$$;

-- Pemilik: ubah stok manual dengan alasan.
create or replace function public.adjust_stock(p_variant_id uuid, p_delta int, p_reason public.stock_reason, p_note text default null)
returns int
language plpgsql security definer set search_path = public
as $$
declare v_stock int;
begin
  if not public.is_owner() then raise exception 'khusus pemilik toko'; end if;
  if p_reason in ('pesanan', 'pembatalan') then raise exception 'alasan ini hanya untuk sistem'; end if;
  update public.product_variants set stock = stock + p_delta
  where id = p_variant_id returning stock into v_stock;
  if not found then raise exception 'varian tidak ditemukan'; end if;
  insert into public.stock_movements (variant_id, delta, reason, note, actor)
  values (p_variant_id, p_delta, p_reason, p_note, auth.uid());
  return v_stock;
end;
$$;

-- Dijalankan terjadwal: batalkan pesanan yang lewat batas bayar.
create or replace function public.expire_unpaid_orders()
returns int
language plpgsql security definer set search_path = public
as $$
declare r record; n int := 0;
begin
  for r in
    select id from public.orders
    where status = 'menunggu_pembayaran' and pay_before < now()
    for update skip locked
  loop
    update public.orders set status = 'dibatalkan', reject_reason = 'Lewat batas waktu pembayaran' where id = r.id;
    perform public.release_reserved(r.id);
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke execute on function public.expire_unpaid_orders() from public, anon, authenticated;

-- Dashboard: hanya pesanan Dibayar sampai Selesai yang dihitung sebagai penjualan.
create or replace view public.sales_lines
with (security_invoker = true) as
select o.id as order_id, o.order_number, o.status, o.paid_at,
       (o.paid_at at time zone 'Asia/Jakarta')::date as paid_date,
       i.product_name, i.variant_label, i.quantity, i.unit_price,
       i.quantity * i.unit_price as line_total,
       c.name as category_name
from public.orders o
join public.order_items i on i.order_id = o.id
left join public.product_variants v on v.id = i.variant_id
left join public.products p on p.id = v.product_id
left join public.categories c on c.id = p.category_id
where o.status in ('dibayar', 'diproses', 'dikirim', 'selesai');

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.store_profile enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.stock_movements enable row level security;
alter table public.showcases enable row level security;
alter table public.showcase_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.shipping_rates enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;

-- Profil
create policy "profil sendiri atau pemilik" on public.profiles for select
  using (id = auth.uid() or public.is_owner());
create policy "ubah profil sendiri" on public.profiles for update
  using (id = auth.uid() or public.is_owner());

-- Alamat
create policy "alamat sendiri" on public.addresses for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "pemilik lihat alamat" on public.addresses for select
  using (public.is_owner());

-- Data publik toko (boleh dibaca tamu). Rekening transfer ada di store_profile: dibaca saat pembayaran.
create policy "baca profil toko" on public.store_profile for select using (true);
create policy "pemilik ubah profil toko" on public.store_profile for all
  using (public.is_owner()) with check (public.is_owner());

create policy "baca kategori" on public.categories for select using (true);
create policy "pemilik kelola kategori" on public.categories for all
  using (public.is_owner()) with check (public.is_owner());

create policy "baca produk aktif" on public.products for select
  using (is_active or public.is_owner());
create policy "pemilik kelola produk" on public.products for all
  using (public.is_owner()) with check (public.is_owner());

create policy "baca foto produk" on public.product_images for select
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.is_owner())));
create policy "pemilik kelola foto" on public.product_images for all
  using (public.is_owner()) with check (public.is_owner());

create policy "baca varian" on public.product_variants for select
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.is_owner())));
create policy "pemilik kelola varian" on public.product_variants for all
  using (public.is_owner()) with check (public.is_owner());

create policy "pemilik baca riwayat stok" on public.stock_movements for select
  using (public.is_owner());

create policy "baca showcase" on public.showcases for select using (true);
create policy "pemilik kelola showcase" on public.showcases for all
  using (public.is_owner()) with check (public.is_owner());
create policy "baca item showcase" on public.showcase_items for select using (true);
create policy "pemilik kelola item showcase" on public.showcase_items for all
  using (public.is_owner()) with check (public.is_owner());

-- Keranjang
create policy "keranjang sendiri" on public.cart_items for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Ongkir
create policy "baca ongkir aktif" on public.shipping_rates for select
  using (is_active or public.is_owner());
create policy "pemilik kelola ongkir" on public.shipping_rates for all
  using (public.is_owner()) with check (public.is_owner());

-- Pesanan: dibaca pemesan atau pemilik. Semua perubahan lewat fungsi di atas (tanpa policy insert/update).
create policy "baca pesanan" on public.orders for select
  using (customer_id = auth.uid() or public.is_owner());
create policy "baca item pesanan" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_owner())));
create policy "baca riwayat status" on public.order_status_history for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_owner())));

-- Pemilik boleh mengubah kurir/resi/catatan langsung (status tetap lewat fungsi).
create policy "pemilik ubah pesanan" on public.orders for update
  using (public.is_owner()) with check (public.is_owner());

-- =====================================================================
-- Storage
-- =====================================================================
insert into storage.buckets (id, name, public) values
  ('product-images', 'product-images', true),
  ('store-media', 'store-media', true),
  ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

create policy "pemilik unggah media toko" on storage.objects for all
  using (bucket_id in ('product-images', 'store-media') and public.is_owner())
  with check (bucket_id in ('product-images', 'store-media') and public.is_owner());

-- Bukti transfer: path <user_id>/<order_id>.jpg, hanya pemesan & pemilik.
create policy "unggah bukti transfer sendiri" on storage.objects for insert
  with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "baca bukti transfer" on storage.objects for select
  using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_owner()));
