import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

export const getMyPosts = async (): Promise<Post[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('posts')
    .select('id, title, file_url, preview_url, share_card_url, price, is_adult, expires_at, view_count, paid_view_count, created_at, updated_at, deleted_at, user_id')
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch posts: ${error.message}`);
  return data ?? [];
};

export const getPostById = async (id: string): Promise<Post | null> => {
  const { data, error } = await supabase
    .from('posts')
    .select('id, title, file_url, preview_url, share_card_url, price, is_adult, expires_at, view_count, paid_view_count, user_id, created_at, updated_at, deleted_at')
    .eq('id', id)
    .is('deleted_at', null)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Failed to fetch post: ${error.message}`);
  }
  return data;
};

export const createPost = async (input: {
  title: string;
  file_url: string;
  preview_url: string;
  share_card_url: string;
  price: number;
  is_adult: boolean;
}): Promise<Post> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('posts')
    .insert({ ...input, user_id: user.id, expires_at })
    .select()
    .single();

  if (error) throw new Error(`Failed to create post: ${error.message}`);
  return data as Post;
};

export const renewPost = async (id: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase
    .from('posts')
    .update({ expires_at, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw new Error(`Failed to renew post: ${error.message}`);
};

export const deletePost = async (id: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { error } = await supabase
    .from('posts')
    .update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw new Error(`Failed to delete post: ${error.message}`);
};
