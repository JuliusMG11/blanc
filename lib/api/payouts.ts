import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Payout = Database['public']['Tables']['payouts']['Row'];

export const getMyPayouts = async (): Promise<Payout[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('payouts')
    .select('id, user_id, amount, status, iban, swift, bic, deleted_at, created_at, updated_at')
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch payouts: ${error.message}`);
  return data ?? [];
};

export const requestPayout = async (amount: number): Promise<Payout> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  if (amount < 20) throw new Error('Minimum payout is $20');

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('iban, swift, bic')
    .eq('id', user.id)
    .single();

  const profile = profileData as { iban: string | null; swift: string | null; bic: string | null } | null;

  if (profileError || !profile?.iban) {
    throw new Error('Please add bank account details before requesting a payout');
  }

  const { data, error } = await supabase
    .from('payouts')
    .insert({
      user_id: user.id,
      amount,
      iban: profile.iban,
      swift: profile.swift!,
      bic: profile.bic!,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to request payout: ${error.message}`);
  return data as Payout;
};
