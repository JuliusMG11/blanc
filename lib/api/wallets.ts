import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Wallet = Database['public']['Tables']['wallets']['Row'];

export const getWallet = async (): Promise<Wallet | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('wallets')
    .select('id, user_id, balance, updated_at')
    .eq('user_id', user.id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Failed to fetch wallet: ${error.message}`);
  }
  return data;
};
