-- ============================================================
-- 001_initial_schema.sql
-- Blanc — initial schema: tables, indexes, RLS, triggers
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- Helpers
-- ────────────────────────────────────────────────────────────

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ────────────────────────────────────────────────────────────
-- profiles
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  TEXT,
  avatar_url    TEXT,
  iban          TEXT,
  swift         TEXT,
  bic           TEXT,
  deleted_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ
);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'display_name'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles: users read own row"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id AND deleted_at IS NULL);

CREATE POLICY "profiles: users update own row"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ────────────────────────────────────────────────────────────
-- wallets
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.wallets (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  balance    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS wallets_user_id_idx ON public.wallets(user_id);

-- Auto-create wallet when profile is created
CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.wallets (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_profile_created
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile();

-- RLS
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wallets: users read own wallet"
  ON public.wallets FOR SELECT
  USING (auth.uid() = user_id);

-- No client INSERT/UPDATE/DELETE — all mutations via Edge Functions

-- ────────────────────────────────────────────────────────────
-- posts
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.posts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  file_url       TEXT NOT NULL,
  preview_url    TEXT NOT NULL,
  share_card_url TEXT NOT NULL,
  price          NUMERIC(10, 2) NOT NULL CHECK (price > 0),
  is_adult       BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at     TIMESTAMPTZ NOT NULL,
  view_count     INTEGER NOT NULL DEFAULT 0,
  paid_view_count INTEGER NOT NULL DEFAULT 0,
  deleted_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS posts_user_id_idx    ON public.posts(user_id);
CREATE INDEX IF NOT EXISTS posts_expires_at_idx ON public.posts(expires_at);

CREATE TRIGGER posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- RLS
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- Authenticated: see all non-deleted, non-expired posts (for viewer flow)
CREATE POLICY "posts: authenticated read active"
  ON public.posts FOR SELECT
  TO authenticated
  USING (deleted_at IS NULL AND expires_at > NOW());

-- Public (anon): same — needed for ViewEntryScreen (no auth)
CREATE POLICY "posts: anon read active"
  ON public.posts FOR SELECT
  TO anon
  USING (deleted_at IS NULL AND expires_at > NOW());

CREATE POLICY "posts: users insert own"
  ON public.posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "posts: users update own"
  ON public.posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND deleted_at IS NULL)
  WITH CHECK (auth.uid() = user_id);

-- No hard DELETE — soft-delete via updated_at/deleted_at only

-- ────────────────────────────────────────────────────────────
-- purchases
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.purchases (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id          UUID NOT NULL REFERENCES public.posts(id) ON DELETE RESTRICT,
  buyer_id         UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  amount_paid      NUMERIC(10, 2) NOT NULL,
  platform_fee     NUMERIC(10, 2) NOT NULL,
  stripe_session_id TEXT NOT NULL UNIQUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS purchases_post_id_idx   ON public.purchases(post_id);
CREATE INDEX IF NOT EXISTS purchases_buyer_id_idx  ON public.purchases(buyer_id);

-- RLS
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "purchases: buyers read own"
  ON public.purchases FOR SELECT
  TO authenticated
  USING (auth.uid() = buyer_id);

-- No client INSERT/UPDATE/DELETE — Edge Function only (service role)

-- ────────────────────────────────────────────────────────────
-- transactions
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.transactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id      UUID NOT NULL REFERENCES public.posts(id) ON DELETE RESTRICT,
  creator_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  buyer_id     UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  gross_amount NUMERIC(10, 2) NOT NULL,
  platform_fee NUMERIC(10, 2) NOT NULL,
  net_amount   NUMERIC(10, 2) NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS transactions_creator_id_idx ON public.transactions(creator_id);
CREATE INDEX IF NOT EXISTS transactions_post_id_idx    ON public.transactions(post_id);

-- RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "transactions: creators read own"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

-- No client INSERT/UPDATE/DELETE — Edge Function only

-- ────────────────────────────────────────────────────────────
-- payouts
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.payouts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount     NUMERIC(10, 2) NOT NULL CHECK (amount >= 20),
  status     TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
  iban       TEXT NOT NULL,
  swift      TEXT NOT NULL,
  bic        TEXT NOT NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS payouts_user_id_idx ON public.payouts(user_id);

CREATE TRIGGER payouts_updated_at
  BEFORE UPDATE ON public.payouts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- RLS
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payouts: users read own"
  ON public.payouts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "payouts: users insert own"
  ON public.payouts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- No client UPDATE/DELETE — admin / Edge Function only

-- ────────────────────────────────────────────────────────────
-- Storage buckets
-- ────────────────────────────────────────────────────────────

-- Run these in the Supabase dashboard → Storage, or via the CLI:
--
-- Private bucket for original uploaded files (signed URLs required)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('posts', 'posts', false);
--
-- Public bucket for blurred previews and share cards
-- INSERT INTO storage.buckets (id, name, public) VALUES ('previews', 'previews', true);
--
-- Storage RLS — allow authenticated users to upload to their own folder:
-- CREATE POLICY "posts storage: owner upload"
--   ON storage.objects FOR INSERT TO authenticated
--   WITH CHECK (bucket_id = 'posts' AND (storage.foldername(name))[1] = auth.uid()::text);
--
-- CREATE POLICY "previews storage: owner upload"
--   ON storage.objects FOR INSERT TO authenticated
--   WITH CHECK (bucket_id = 'previews' AND (storage.foldername(name))[1] = auth.uid()::text);
--
-- CREATE POLICY "previews storage: public read"
--   ON storage.objects FOR SELECT TO anon, authenticated
--   USING (bucket_id = 'previews');
