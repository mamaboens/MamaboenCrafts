import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import type { Session } from '@supabase/supabase-js';

import { queryClient } from '@/lib/queryClient';
import { supabase } from '@/lib/supabase';

export type Role = 'customer' | 'owner';
export type Profile = { id: string; fullName: string; whatsapp: string | null; role: Role };
export type ProfileStatus = 'idle' | 'loading' | 'loaded' | 'error';

const PUBLIC_QUERY_KEYS = new Set(['products', 'categories', 'store-profile', 'showcases']);

type AuthState = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  profileStatus: ProfileStatus;
  role: Role | null;
  reloadProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (p: { email: string; password: string; fullName: string }) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateProfile: (p: { fullName: string; whatsapp: string | null }) => Promise<void>;
  /** true saat sesi dibuka dari tautan reset password. */
  recovering: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

/** Pesan error Supabase Auth dalam bahasa pelanggan, dengan langkah berikutnya. */
export function authMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/invalid login credentials/i.test(msg)) return 'Email atau password salah. Periksa lagi, atau atur ulang password.';
  if (/email not confirmed/i.test(msg)) return 'Email belum dikonfirmasi. Buka tautan di email pendaftaran, lalu masuk lagi.';
  if (/already registered|already exists/i.test(msg)) return 'Email ini sudah terdaftar. Silakan masuk, atau atur ulang password.';
  if (/password should be at least|weak password/i.test(msg)) return 'Password minimal 8 karakter. Gabungkan huruf dan angka.';
  if (/rate limit|too many/i.test(msg)) return 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.';
  if (/fetch|network/i.test(msg)) return 'Koneksi terputus. Periksa internet, lalu coba lagi.';
  return 'Ada kendala di server. Coba lagi beberapa saat lagi.';
}

function resetRedirect() {
  return Platform.OS === 'web' && typeof window !== 'undefined'
    ? `${window.location.origin}/atur-ulang-password`
    : Linking.createURL('/atur-ulang-password');
}

function clearPrivateCache() {
  queryClient.removeQueries({
    predicate: (q) => !PUBLIC_QUERY_KEYS.has(String(q.queryKey[0])),
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabase);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('idle');
  const [recovering, setRecovering] = useState(false);

  const loadProfile = useCallback(async (uid: string) => {
    if (!supabase) return;
    setProfileStatus('loading');
    try {
      const { data, error } = await supabase.from('profiles').select('id, full_name, whatsapp, role').eq('id', uid).maybeSingle();
      if (error) {
        setProfileStatus('error');
        return;
      }
      setProfile(data ? { id: data.id, fullName: data.full_name, whatsapp: data.whatsapp, role: data.role } : null);
      setProfileStatus('loaded');
    } catch {
      setProfileStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) await loadProfile(data.session.user.id);
      else setProfileStatus('idle');
      if (active) setReady(true);
    }).catch(() => {
      if (active) setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (s) {
        loadProfile(s.user.id);
      } else {
        setProfile(null);
        setProfileStatus('idle');
        clearPrivateCache();
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const reloadProfile = useCallback(async () => {
    if (session) await loadProfile(session.user.id);
  }, [session, loadProfile]);

  const value = useMemo<AuthState>(() => ({
    ready,
    session,
    profile,
    profileStatus,
    role: session ? profile?.role ?? 'customer' : null,
    recovering,
    reloadProfile,
    signIn: async (email, password) => {
      if (!supabase) throw new Error('fetch');
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    },
    signUp: async ({ email, password, fullName }) => {
      if (!supabase) throw new Error('fetch');
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(), password, options: { data: { full_name: fullName.trim() } },
      });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    },
    signOut: async () => {
      await supabase?.auth.signOut();
      clearPrivateCache();
    },
    requestPasswordReset: async (email) => {
      if (!supabase) throw new Error('fetch');
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: resetRedirect() });
      if (error) throw error;
    },
    updatePassword: async (password) => {
      if (!supabase) throw new Error('fetch');
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setRecovering(false);
    },
    updateProfile: async ({ fullName, whatsapp }) => {
      if (!supabase || !session) throw new Error('fetch');
      const { error } = await supabase.from('profiles')
        .update({ full_name: fullName.trim(), whatsapp: whatsapp?.trim() || null })
        .eq('id', session.user.id);
      if (error) throw error;
      await loadProfile(session.user.id);
    },
  }), [ready, session, profile, profileStatus, recovering, reloadProfile, loadProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus di dalam AuthProvider');
  return ctx;
}
