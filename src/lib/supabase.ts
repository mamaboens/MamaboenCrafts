import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { SUPABASE_KEY, SUPABASE_URL } from './config';

const url = SUPABASE_URL;
const anonKey = SUPABASE_KEY;

/**
 * Klien Supabase. Alamat dan kunci publik dari src/lib/config.ts (bisa ditimpa .env).
 * Hanya kunci publik (anon/publishable) yang boleh ada di aplikasi; service key tidak pernah di sini.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, // Di web, tautan reset password membawa token di URL.
          detectSessionInUrl: Platform.OS === 'web' },
      })
    : null;
