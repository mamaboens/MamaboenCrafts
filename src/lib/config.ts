/**
 * Alamat server toko (Supabase project mamaboen-crafts, ref ejhilzxunbusiywdjyfg).
 *
 * Kunci di bawah adalah kunci publik (publishable): memang dirancang untuk dibawa aplikasi,
 * dan semua akses data tetap dibatasi Row Level Security di database.
 * Kunci rahasia (secret / service_role) tidak pernah boleh ditaruh di sini.
 *
 * Nilai di file .env (EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY) didahulukan bila ada,
 * misalnya untuk menunjuk ke project Supabase lain saat uji coba.
 */
const DEFAULT_URL = 'https://ejhilzxunbusiywdjyfg.supabase.co';
const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_GvecYgWotDNpiGyX7umkqg_Y6H_EWJo';

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || DEFAULT_URL;
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_PUBLISHABLE_KEY;
