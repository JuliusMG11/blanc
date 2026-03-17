import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

export const getProfile = async (): Promise<Profile | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, iban, swift, bic, deleted_at, created_at, updated_at')
    .eq('id', user.id)
    .is('deleted_at', null)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Failed to fetch profile: ${error.message}`);
  }
  return data;
};

export const updateProfile = async (
  input: Partial<Pick<Profile, 'display_name' | 'avatar_url' | 'iban' | 'swift' | 'bic'>>
): Promise<Profile> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq('id', user.id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update profile: ${error.message}`);
  return data as Profile;
};

export const deleteAccount = async (): Promise<void> => {
  const { error } = await supabase.functions.invoke('delete-account');
  if (error) throw new Error(`Failed to delete account: ${error.message}`);
};
