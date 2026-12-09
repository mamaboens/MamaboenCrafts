-- Fase 2: panel pemilik. Simpan produk dan showcase dalam satu transaksi,
-- supaya produk tidak pernah tersimpan setengah (misal tanpa varian).

create or replace function public.slugify(p text)
returns text
language sql immutable set search_path = public
as $$
  select trim(both '-' from regexp_replace(
    translate(lower(coalesce(p, '')), 'àáâäãåèéêëìíîïòóôöõùúûüñç', 'aaaaaaeeeeiiiiooooouuuunc'),
    '[^a-z0-9]+', '-', 'g'))
$$;

-- p: {id?, name, category_id, material, description, is_active, low_stock_threshold,
--     images: [path], variants: [{id?, label, price, initial_stock?}]}
create or replace function public.owner_save_product(p jsonb)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := nullif(p->>'id', '')::uuid;
  v_name text := btrim(coalesce(p->>'name', ''));
  v_base text;
  v_slug text;
  v_n int := 1;
  v_keep uuid[];
  v jsonb;
  v_vid uuid;
  v_init int;
  i int := 0;
begin
  if not public.is_owner() then raise exception 'khusus pemilik toko'; end if;
  if v_name = '' then raise exception 'nama produk wajib diisi'; end if;
  if jsonb_array_length(coalesce(p->'variants', '[]')) = 0 then raise exception 'minimal satu varian'; end if;
  if jsonb_array_length(coalesce(p->'images', '[]')) > 6 then raise exception 'foto maksimal 6'; end if;

  if v_id is null then
    v_base := nullif(public.slugify(v_name), '');
    if v_base is null then v_base := 'produk'; end if;
    v_slug := v_base;
    while exists (select 1 from public.products where slug = v_slug) loop
      v_n := v_n + 1;
      v_slug := v_base || '-' || v_n;
    end loop;
    insert into public.products (slug, category_id, name, material, description, is_active, low_stock_threshold)
    values (v_slug, (p->>'category_id')::uuid, v_name, coalesce(p->>'material', ''), coalesce(p->>'description', ''),
            coalesce((p->>'is_active')::boolean, true), coalesce((p->>'low_stock_threshold')::int, 3))
    returning id into v_id;
  else
    update public.products set
      category_id = (p->>'category_id')::uuid,
      name = v_name,
      material = coalesce(p->>'material', ''),
      description = coalesce(p->>'description', ''),
      is_active = coalesce((p->>'is_active')::boolean, true),
      low_stock_threshold = coalesce((p->>'low_stock_threshold')::int, 3)
    where id = v_id;
    if not found then raise exception 'produk tidak ditemukan'; end if;
  end if;

  -- Varian yang dihapus: tolak bila masih dikunci pesanan yang belum dibayar.
  select coalesce(array_agg((x->>'id')::uuid), '{}') into v_keep
  from jsonb_array_elements(p->'variants') x where nullif(x->>'id', '') is not null;
  if exists (select 1 from public.product_variants where product_id = v_id and not (id = any (v_keep)) and reserved > 0) then
    raise exception 'varian yang dihapus masih dipesan dan menunggu pembayaran';
  end if;
  delete from public.product_variants where product_id = v_id and not (id = any (v_keep));

  -- Label sementara agar tukar nama antar-varian tidak bentrok dengan unique (product_id, label).
  update public.product_variants set label = id::text where product_id = v_id;

  for v in select * from jsonb_array_elements(p->'variants') loop
    if btrim(coalesce(v->>'label', '')) = '' then raise exception 'nama varian wajib diisi'; end if;
    if coalesce((v->>'price')::int, 0) <= 0 then raise exception 'harga varian % harus lebih dari 0', v->>'label'; end if;
    v_vid := nullif(v->>'id', '')::uuid;
    if v_vid is null then
      insert into public.product_variants (product_id, label, price, stock, sort_order)
      values (v_id, btrim(v->>'label'), (v->>'price')::int, 0, i) returning id into v_vid;
      v_init := coalesce((v->>'initial_stock')::int, 0);
      if v_init < 0 then raise exception 'stok awal tidak boleh minus'; end if;
      if v_init > 0 then
        update public.product_variants set stock = v_init where id = v_vid;
        insert into public.stock_movements (variant_id, delta, reason, note, actor)
        values (v_vid, v_init, 'produksi', 'Stok awal', auth.uid());
      end if;
    else
      update public.product_variants set label = btrim(v->>'label'), price = (v->>'price')::int, sort_order = i
      where id = v_vid and product_id = v_id;
      if not found then raise exception 'varian tidak ditemukan'; end if;
    end if;
    i := i + 1;
  end loop;

  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, path, sort_order)
  select v_id, x.path, x.ord - 1
  from jsonb_array_elements_text(coalesce(p->'images', '[]')) with ordinality as x(path, ord);

  return v_id;
end;
$$;

create or replace function public.owner_delete_product(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_owner() then raise exception 'khusus pemilik toko'; end if;
  if exists (select 1 from public.product_variants where product_id = p_id and reserved > 0) then
    raise exception 'produk masih dipesan dan menunggu pembayaran';
  end if;
  delete from public.products where id = p_id;
end;
$$;

-- p: {month: 'YYYY-MM', theme, description, banner_path, items: [{product_id, kind}]}; urutan = urutan array per jenis.
create or replace function public.owner_save_showcase(p jsonb)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_owner() then raise exception 'khusus pemilik toko'; end if;
  if btrim(coalesce(p->>'theme', '')) = '' then raise exception 'tema wajib diisi'; end if;
  insert into public.showcases (month, theme, description, banner_path)
  values (p->>'month', btrim(p->>'theme'), nullif(btrim(coalesce(p->>'description', '')), ''), nullif(p->>'banner_path', ''))
  on conflict (month) do update set theme = excluded.theme, description = excluded.description, banner_path = excluded.banner_path
  returning id into v_id;

  delete from public.showcase_items where showcase_id = v_id;
  insert into public.showcase_items (showcase_id, product_id, kind, sort_order)
  select v_id, (x->>'product_id')::uuid, (x->>'kind')::public.showcase_kind,
         (row_number() over (partition by x->>'kind' order by ord))::int - 1
  from jsonb_array_elements(coalesce(p->'items', '[]')) with ordinality as t(x, ord)
  on conflict do nothing;
  return v_id;
end;
$$;

revoke execute on function public.owner_save_product(jsonb) from public, anon;
revoke execute on function public.owner_delete_product(uuid) from public, anon;
revoke execute on function public.owner_save_showcase(jsonb) from public, anon;
grant execute on function public.owner_save_product(jsonb) to authenticated;
grant execute on function public.owner_delete_product(uuid) to authenticated;
grant execute on function public.owner_save_showcase(jsonb) to authenticated;
