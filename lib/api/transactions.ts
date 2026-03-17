import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Transaction = Database['public']['Tables']['transactions']['Row'];

export const getMyTransactions = async (): Promise<Transaction[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('transactions')
    .select('id, post_id, creator_id, buyer_id, gross_amount, platform_fee, net_amount, created_at')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch transactions: ${error.message}`);
  return data ?? [];
};
