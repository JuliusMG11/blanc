import { supabase } from '@/lib/supabase/client';

export const checkPurchase = async (postId: string): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data } = await supabase
    .from('purchases')
    .select('id')
    .eq('post_id', postId)
    .eq('buyer_id', user.id)
    .single();

  return !!data;
};
