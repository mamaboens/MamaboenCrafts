-- Fungsi trigger tidak boleh dipanggil lewat API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_order_status() from public, anon, authenticated;
revoke execute on function public.guard_profile_role() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

-- Fungsi bisnis: hanya pengguna yang login (pengecekan pemilik/pemesan tetap di dalam fungsi).
revoke execute on function public.place_order(uuid, uuid, text) from public, anon;
revoke execute on function public.submit_payment_proof(uuid, text) from public, anon;
revoke execute on function public.cancel_order(uuid) from public, anon;
revoke execute on function public.confirm_received(uuid) from public, anon;
revoke execute on function public.review_payment(uuid, boolean, text) from public, anon;
revoke execute on function public.advance_order(uuid, text) from public, anon;
revoke execute on function public.adjust_stock(uuid, int, public.stock_reason, text) from public, anon;
grant execute on function public.place_order(uuid, uuid, text) to authenticated;
grant execute on function public.submit_payment_proof(uuid, text) to authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;
grant execute on function public.confirm_received(uuid) to authenticated;
grant execute on function public.review_payment(uuid, boolean, text) to authenticated;
grant execute on function public.advance_order(uuid, text) to authenticated;
grant execute on function public.adjust_stock(uuid, int, public.stock_reason, text) to authenticated;
-- is_owner() tetap bisa dipanggil anon karena dipakai di policy baca katalog; hanya mengembalikan boolean.
