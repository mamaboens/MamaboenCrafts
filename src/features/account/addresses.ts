import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';

export type Address = {
  id: string;
  recipient: string;
  phone: string;
  street: string;
  city: string;
  postal_code: string;
  is_default: boolean;
};

export type AddressInput = Omit<Address, 'id'>;

export function useAddresses() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ['addresses', session?.user.id],
    enabled: !!session && !!supabase,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from('addresses')
        .select('id, recipient, phone, street, city, postal_code, is_default')
        .order('is_default', { ascending: false })
        .order('created_at');
      if (error) throw error;
      return data as Address[];
    },
  });
}

/** Simpan alamat. Bila dijadikan utama, alamat utama lama dilepas dulu (satu alamat utama per akun). */
export function useSaveAddress() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AddressInput }) => {
      const uid = session!.user.id;
      if (input.is_default) {
        const { error } = await supabase!.from('addresses').update({ is_default: false }).eq('user_id', uid).eq('is_default', true);
        if (error) throw error;
      }
      const row = { ...input, user_id: uid };
      const { error } = id
        ? await supabase!.from('addresses').update(row).eq('id', id)
        : await supabase!.from('addresses').insert(row);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase!.from('addresses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });
}
