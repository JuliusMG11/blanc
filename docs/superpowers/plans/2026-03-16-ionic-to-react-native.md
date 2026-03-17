# Ionic → React Native (Expo) Refactor — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the Blanc Ionic/React + Firebase web app to React Native (Expo) + Supabase, preserving all features and matching the design system documented in `.claude/`.

**Architecture:** File-based routing with Expo Router v6. Auth guard in the root `_layout.tsx` splits the app into `(auth)` and `(tabs)` stacks. All backend calls go through typed `lib/api/` functions using the Supabase client. No business logic inside screen files.

**Tech Stack:** React Native 0.81, Expo 54, Expo Router v6, Supabase JS, react-hook-form, @gorhom/bottom-sheet, expo-image-picker, expo-document-picker, stripe-react-native, @expo-google-fonts/urbanist, @expo-google-fonts/kanit

---

## Source Reference

Original Ionic project: `../Vue version/src/`
- Pages: `pages/{introPage,registerPage,ForgotPasswordPage,mainPage,PostsPage,PostPage,walletPage,profilePage}/`
- Components: `components/{Atoms,Moleculas,Organisms}/`
- Utils: `utyls/`

Design system: `blanc/.claude/design-system.md`
API conventions: `blanc/.claude/api-conventions.md`

---

## File Map

### New / heavily changed files

```
blanc/
├── app/
│   ├── _layout.tsx                        MODIFY — root layout: auth guard, font loading, Supabase session
│   ├── (auth)/
│   │   ├── _layout.tsx                    CREATE — auth stack (Stack, no tabs)
│   │   ├── index.tsx                      CREATE — LoginScreen
│   │   ├── register.tsx                   CREATE — RegisterScreen
│   │   └── forgot-password.tsx            CREATE — ForgotPasswordScreen
│   ├── (tabs)/
│   │   ├── _layout.tsx                    MODIFY — tab bar matching design system
│   │   ├── index.tsx                      MODIFY → MainScreen (upload, price, share)
│   │   ├── posts.tsx                      CREATE — PostsScreen
│   │   ├── wallet.tsx                     CREATE — WalletScreen
│   │   └── profile.tsx                    CREATE — ProfileScreen
│   ├── posts/
│   │   └── [id].tsx                       CREATE — PostDetailScreen
│   └── view/
│       └── [id].tsx                       CREATE — ViewEntryScreen (public, no auth)
│
├── components/
│   ├── ui/
│   │   ├── Button.tsx                     CREATE — primary/dark/ghost variants
│   │   ├── Input.tsx                      CREATE — standard text input + error display
│   │   ├── PostBox.tsx                    CREATE — post card (thumbnail, price, expiry)
│   │   ├── Badge.tsx                      CREATE — status badge (active/expired/pending)
│   │   └── Separator.tsx                  CREATE — "OR" separator
│   └── modals/
│       ├── BankInfoModal.tsx              CREATE — IBAN/SWIFT/BIC + personal info
│       └── ProfileInfoModal.tsx           CREATE — display name + avatar edit
│
├── lib/
│   ├── supabase/
│   │   └── client.ts                      CREATE — Supabase anon client
│   ├── api/
│   │   ├── auth.ts                        CREATE — login, register, logout, forgot-password
│   │   ├── profiles.ts                    CREATE — getProfile, updateProfile, deleteAccount
│   │   ├── posts.ts                       CREATE — createPost, getPosts, getPostById, renewPost, expirePost
│   │   ├── purchases.ts                   CREATE — checkPurchase
│   │   ├── wallets.ts                     CREATE — getWallet
│   │   ├── transactions.ts                CREATE — getTransactions
│   │   └── payouts.ts                     CREATE — requestPayout, getPayouts
│   ├── types/
│   │   ├── database.types.ts              CREATE — Supabase generated types (scaffold, fill after schema)
│   │   └── navigation.types.ts            CREATE — route param types
│   └── utils/
│       ├── formatDate.ts                  CREATE — "MMM D" formatter
│       ├── formatPrice.ts                 CREATE — USD formatter
│       ├── shortenUrl.ts                  CREATE — TinyURL wrapper
│       ├── socialShare.ts                 CREATE — WhatsApp/Telegram/Twitter/native share
│       └── calculateExpiry.ts             CREATE — 24h expiry from created_at
│
└── constants/
    └── theme.ts                           MODIFY — replace default Colors with design system tokens
```

---

## Chunk 1: Foundation

### Task 1: Install dependencies

- [ ] **Step 1: Install all required packages**

```bash
cd /Users/juliuspetrik/Documents/Github/blanc/blanc

npx expo install \
  @supabase/supabase-js \
  @react-native-async-storage/async-storage \
  react-hook-form \
  @gorhom/bottom-sheet \
  expo-image-picker \
  expo-document-picker \
  expo-media-library \
  expo-file-system \
  expo-image-manipulator \
  expo-sharing \
  expo-clipboard \
  @expo-google-fonts/urbanist \
  @expo-google-fonts/kanit \
  @stripe/stripe-react-native \
  react-native-url-polyfill
```

- [ ] **Step 2: Verify no peer dependency errors**

Run: `npx expo install --check`
Expected: No errors

---

### Task 2: Theme constants

**Files:**
- Modify: `constants/theme.ts`

- [ ] **Step 1: Replace default Colors with design system tokens**

```typescript
// constants/theme.ts

export const colors = {
  // Brand
  primary: '#6A2EFD',
  primaryDark: '#4920B0',
  gradientStart: '#12C2E9',
  gradientEnd: '#6A2EFD',

  // Backgrounds
  background: '#FFFFFF',
  backgroundDark: '#121212',
  surface: '#F4F4F4',
  tabBar: '#282828',
  tabIconActive: '#5A41A0',

  // Text
  foreground: '#000000',
  foregroundDark: '#121212',
  muted: '#ABABAB',
  onDark: '#FFFFFF',

  // Borders
  border: '#CACACA',

  // Status
  success: '#2DD36F',
  warning: '#FFC409',
  destructive: '#EB445A',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 32,
  full: 9999,
} as const;

export const typography = {
  heading1: { fontSize: 32, fontWeight: '900' as const, fontStyle: 'italic' as const, textTransform: 'uppercase' as const },
  heading2: { fontSize: 24, fontWeight: '700' as const },
  heading3: { fontSize: 18, fontWeight: '800' as const },
  bodyLarge: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  bodyBold: { fontSize: 16, fontWeight: '700' as const },
  caption: { fontSize: 14, fontWeight: '700' as const },
  micro: { fontSize: 12, fontWeight: '700' as const },
  price: { fontSize: 42, fontWeight: '700' as const },
} as const;

// Keep for backward compat with existing Expo template files
export const Colors = {
  light: { text: colors.foreground, background: colors.background, tint: colors.primary, tabIconDefault: colors.muted, tabIconSelected: colors.primary },
  dark: { text: colors.onDark, background: colors.backgroundDark, tint: colors.primary, tabIconDefault: colors.muted, tabIconSelected: colors.primary },
};
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors from theme.ts

- [ ] **Step 3: Commit**

```bash
git add constants/theme.ts
git commit -m "feat: add design system tokens to constants/theme.ts"
```

---

### Task 3: Supabase client

**Files:**
- Create: `lib/supabase/client.ts`

> **Note:** The project uses Supabase instead of Firebase. The anon key and URL must come from environment variables. For now we scaffold with placeholder env vars — fill in real values after Supabase project is created.

- [ ] **Step 1: Create Supabase client**

```typescript
// lib/supabase/client.ts
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/types/database.types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

- [ ] **Step 2: Create env file**

Create `.env.local` (already in .gitignore):
```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

- [ ] **Step 3: Scaffold database types**

```typescript
// lib/types/database.types.ts
// Generated by: supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/types/database.types.ts
// Re-run after every schema change.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          iban: string | null;
          swift: string | null;
          bic: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      posts: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          file_url: string;
          preview_url: string;
          share_card_url: string;
          price: number;
          is_adult: boolean;
          expires_at: string;
          view_count: number;
          paid_view_count: number;
          deleted_at: string | null;
          created_at: string;
          updated_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['posts']['Row'], 'id' | 'created_at' | 'view_count' | 'paid_view_count'>;
        Update: Partial<Database['public']['Tables']['posts']['Insert']>;
      };
      purchases: {
        Row: {
          id: string;
          post_id: string;
          buyer_id: string | null;
          amount_paid: number;
          platform_fee: number;
          stripe_session_id: string;
          created_at: string;
        };
        Insert: never; // Created by Edge Function only
        Update: never;
      };
      wallets: {
        Row: {
          id: string;
          user_id: string;
          balance: number;
          updated_at: string | null;
        };
        Insert: never;
        Update: never;
      };
      transactions: {
        Row: {
          id: string;
          post_id: string;
          creator_id: string;
          buyer_id: string | null;
          gross_amount: number;
          platform_fee: number;
          net_amount: number;
          created_at: string;
        };
        Insert: never;
        Update: never;
      };
      payouts: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          status: 'pending' | 'processing' | 'completed' | 'rejected';
          iban: string;
          swift: string;
          bic: string;
          deleted_at: string | null;
          created_at: string;
          updated_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['payouts']['Row'], 'id' | 'created_at' | 'status'>;
        Update: Partial<Database['public']['Tables']['payouts']['Insert']>;
      };
    };
  };
};
```

- [ ] **Step 4: Create navigation types**

```typescript
// lib/types/navigation.types.ts
export type RootStackParamList = {
  '(tabs)': undefined;
  '(auth)': undefined;
  'posts/[id]': { id: string };
  'view/[id]': { id: string };
};
```

- [ ] **Step 5: Commit**

```bash
git add lib/ .env.local
git commit -m "feat: scaffold Supabase client and database types"
```

---

### Task 4: Utility functions

**Files:**
- Create: `lib/utils/formatDate.ts`
- Create: `lib/utils/formatPrice.ts`
- Create: `lib/utils/shortenUrl.ts`
- Create: `lib/utils/socialShare.ts`
- Create: `lib/utils/calculateExpiry.ts`

- [ ] **Step 1: formatDate**

```typescript
// lib/utils/formatDate.ts
export const formatDate = (timestamp: string): string => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
```

- [ ] **Step 2: formatPrice**

```typescript
// lib/utils/formatPrice.ts
export const formatPrice = (price: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
```

- [ ] **Step 3: calculateExpiry**

```typescript
// lib/utils/calculateExpiry.ts
export const calculateExpiryDate = (createdAt: string): Date => {
  const created = new Date(createdAt);
  return new Date(created.getTime() + 24 * 60 * 60 * 1000);
};

export const isExpired = (expiresAt: string): boolean =>
  new Date(expiresAt) < new Date();

export const getTimeRemaining = (expiresAt: string): string => {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
};
```

- [ ] **Step 4: shortenUrl**

```typescript
// lib/utils/shortenUrl.ts
export const shortenUrl = async (url: string): Promise<string> => {
  try {
    const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`);
    if (!res.ok) return url;
    return await res.text();
  } catch {
    return url;
  }
};
```

- [ ] **Step 5: socialShare**

```typescript
// lib/utils/socialShare.ts
import { Share, Linking } from 'react-native';

export const shareToWhatsApp = (link: string): void => {
  Linking.openURL(`whatsapp://send?text=Check this out: ${encodeURIComponent(link)}`);
};

export const shareToTelegram = (link: string): void => {
  Linking.openURL(`https://t.me/share/url?url=${encodeURIComponent(link)}`);
};

export const shareToTwitter = (link: string): void => {
  Linking.openURL(`https://twitter.com/intent/tweet?url=${encodeURIComponent(link)}`);
};

export const globalShare = async (link: string): Promise<void> => {
  await Share.share({ message: link, url: link });
};
```

- [ ] **Step 6: Verify TypeScript**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 7: Commit**

```bash
git add lib/utils/
git commit -m "feat: add utility functions (formatDate, formatPrice, expiry, share)"
```

---

## Chunk 2: API Layer

### Task 5: Auth API

**Files:**
- Create: `lib/api/auth.ts`

- [ ] **Step 1: Write auth functions**

```typescript
// lib/api/auth.ts
import { supabase } from '@/lib/supabase/client';

export const login = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
};

export const register = async (email: string, password: string, displayName: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) throw new Error(error.message);
  return data;
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
};

export const forgotPassword = async (email: string) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw new Error(error.message);
};

export const getSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
};
```

- [ ] **Step 2: Commit**

```bash
git add lib/api/auth.ts
git commit -m "feat: add auth API layer"
```

---

### Task 6: Posts API

**Files:**
- Create: `lib/api/posts.ts`

- [ ] **Step 1: Write posts functions**

```typescript
// lib/api/posts.ts
import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

export const getMyPosts = async (): Promise<Post[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('posts')
    .select('id, title, file_url, preview_url, share_card_url, price, is_adult, expires_at, view_count, paid_view_count, created_at')
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch posts: ${error.message}`);
  return data ?? [];
};

export const getPostById = async (id: string): Promise<Post | null> => {
  const { data, error } = await supabase
    .from('posts')
    .select('id, title, file_url, preview_url, share_card_url, price, is_adult, expires_at, view_count, paid_view_count, user_id, created_at')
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
  return data;
};

export const renewPost = async (id: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase
    .from('posts')
    .update({ expires_at })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw new Error(`Failed to renew post: ${error.message}`);
};

export const deletePost = async (id: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { error } = await supabase
    .from('posts')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw new Error(`Failed to delete post: ${error.message}`);
};
```

- [ ] **Step 2: Commit**

```bash
git add lib/api/posts.ts
git commit -m "feat: add posts API layer"
```

---

### Task 7: Remaining API files

**Files:**
- Create: `lib/api/profiles.ts`
- Create: `lib/api/wallets.ts`
- Create: `lib/api/transactions.ts`
- Create: `lib/api/payouts.ts`
- Create: `lib/api/purchases.ts`

- [ ] **Step 1: profiles.ts**

```typescript
// lib/api/profiles.ts
import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

export const getProfile = async (): Promise<Profile | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, iban, swift, bic, created_at')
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
  return data;
};

export const deleteAccount = async (): Promise<void> => {
  // Calls Edge Function for privileged deletion
  const { error } = await supabase.functions.invoke('delete-account');
  if (error) throw new Error(`Failed to delete account: ${error.message}`);
};
```

- [ ] **Step 2: wallets.ts**

```typescript
// lib/api/wallets.ts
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
```

- [ ] **Step 3: transactions.ts**

```typescript
// lib/api/transactions.ts
import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Transaction = Database['public']['Tables']['transactions']['Row'];

export const getMyTransactions = async (): Promise<Transaction[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('transactions')
    .select('id, post_id, gross_amount, platform_fee, net_amount, created_at')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch transactions: ${error.message}`);
  return data ?? [];
};
```

- [ ] **Step 4: payouts.ts**

```typescript
// lib/api/payouts.ts
import { supabase } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

type Payout = Database['public']['Tables']['payouts']['Row'];

export const getMyPayouts = async (): Promise<Payout[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');

  const { data, error } = await supabase
    .from('payouts')
    .select('id, amount, status, iban, swift, bic, created_at')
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

  // Fetch profile for banking info
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('iban, swift, bic')
    .eq('id', user.id)
    .single();

  if (profileError || !profile?.iban) throw new Error('Please add bank account details before requesting a payout');

  const { data, error } = await supabase
    .from('payouts')
    .insert({ user_id: user.id, amount, iban: profile.iban, swift: profile.swift!, bic: profile.bic! })
    .select()
    .single();

  if (error) throw new Error(`Failed to request payout: ${error.message}`);
  return data;
};
```

- [ ] **Step 5: purchases.ts**

```typescript
// lib/api/purchases.ts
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
```

- [ ] **Step 6: Commit**

```bash
git add lib/api/
git commit -m "feat: add complete API layer (profiles, wallets, transactions, payouts, purchases)"
```

---

## Chunk 3: UI Components

### Task 8: Button component

**Files:**
- Create: `components/ui/Button.tsx`

- [ ] **Step 1: Write Button**

```typescript
// components/ui/Button.tsx
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, TouchableOpacityProps } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';

type ButtonVariant = 'primary' | 'dark' | 'ghost';

interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
}

export const Button = ({ label, variant = 'primary', loading = false, style, disabled, ...props }: ButtonProps) => (
  <TouchableOpacity
    style={[styles.base, styles[variant], (disabled || loading) && styles.disabled, style]}
    disabled={disabled || loading}
    accessibilityRole="button"
    accessibilityLabel={label}
    {...props}
  >
    {loading
      ? <ActivityIndicator color={variant === 'ghost' ? colors.foreground : colors.onDark} />
      : <Text style={[styles.label, variant === 'ghost' && styles.labelGhost]}>{label}</Text>
    }
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  base: {
    height: 56,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  primary: { backgroundColor: colors.primary },
  dark: { backgroundColor: colors.backgroundDark },
  ghost: { backgroundColor: colors.surface },
  disabled: { opacity: 0.5 },
  label: { ...typography.bodyLarge, color: colors.onDark },
  labelGhost: { color: colors.foreground },
});
```

- [ ] **Step 2: Verify TypeScript**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add components/ui/Button.tsx
git commit -m "feat: add Button UI component"
```

---

### Task 9: Input component

**Files:**
- Create: `components/ui/Input.tsx`

- [ ] **Step 1: Write Input**

```typescript
// components/ui/Input.tsx
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export const Input = ({ label, error, style, ...props }: InputProps) => (
  <View style={styles.wrapper}>
    {label && <Text style={styles.label}>{label}</Text>}
    <TextInput
      style={[styles.input, error && styles.inputError, style]}
      placeholderTextColor={colors.muted}
      accessibilityLabel={label}
      {...props}
    />
    {error && <Text style={styles.error}>{error}</Text>}
  </View>
);

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { ...typography.caption, color: colors.foreground },
  input: {
    height: 52,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
    color: colors.foreground,
  },
  inputError: { borderColor: colors.destructive, borderWidth: 2 },
  error: { ...typography.micro, color: colors.destructive },
});
```

- [ ] **Step 2: Commit**

```bash
git add components/ui/Input.tsx
git commit -m "feat: add Input UI component"
```

---

### Task 10: PostBox component

**Files:**
- Create: `components/ui/PostBox.tsx`

- [ ] **Step 1: Write PostBox**

```typescript
// components/ui/PostBox.tsx
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { formatPrice } from '@/lib/utils/formatPrice';
import { formatDate } from '@/lib/utils/formatDate';
import { getTimeRemaining, isExpired } from '@/lib/utils/calculateExpiry';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

interface PostBoxProps {
  post: Post;
  onPress: () => void;
}

export const PostBox = ({ post, onPress }: PostBoxProps) => {
  const expired = isExpired(post.expires_at);
  const timeLeft = getTimeRemaining(post.expires_at);

  return (
    <TouchableOpacity
      style={[styles.card, expired && styles.cardExpired]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Post: ${post.title}`}
    >
      <View style={styles.media}>
        <Image source={{ uri: post.preview_url }} style={styles.image} resizeMode="cover" accessibilityLabel={post.title} />
        {expired && (
          <View style={styles.expiredOverlay}>
            <Text style={styles.expiredText}>Expired</Text>
          </View>
        )}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{post.title}</Text>
        <Text style={styles.price}>{formatPrice(post.price)}</Text>
        <View style={styles.meta}>
          <Text style={styles.metaText}>{post.paid_view_count} paid views</Text>
          <Text style={styles.metaText}>{expired ? formatDate(post.created_at) : timeLeft}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden' },
  cardExpired: { opacity: 0.6 },
  media: { height: 230, backgroundColor: colors.border },
  image: { width: '100%', height: '100%' },
  expiredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiredText: { ...typography.bodyBold, color: colors.onDark },
  info: { padding: spacing.md, gap: spacing.xs },
  title: { ...typography.heading3, color: colors.foreground },
  price: { ...typography.bodyBold, color: colors.primary },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { ...typography.caption, color: colors.muted },
});
```

- [ ] **Step 2: Commit**

```bash
git add components/ui/PostBox.tsx
git commit -m "feat: add PostBox UI component"
```

---

### Task 11: Badge and Separator

**Files:**
- Create: `components/ui/Badge.tsx`
- Create: `components/ui/Separator.tsx`

- [ ] **Step 1: Badge**

```typescript
// components/ui/Badge.tsx
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';

type BadgeStatus = 'active' | 'expired' | 'pending' | 'processing' | 'completed' | 'rejected';

const statusColor: Record<BadgeStatus, string> = {
  active: colors.success,
  expired: colors.muted,
  pending: colors.warning,
  processing: colors.warning,
  completed: colors.success,
  rejected: colors.destructive,
};

export const Badge = ({ status }: { status: BadgeStatus }) => (
  <View style={[styles.badge, { backgroundColor: statusColor[status] }]}>
    <Text style={styles.text}>{status.charAt(0).toUpperCase() + status.slice(1)}</Text>
  </View>
);

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  text: { ...typography.micro, color: colors.onDark },
});
```

- [ ] **Step 2: Separator**

```typescript
// components/ui/Separator.tsx
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/constants/theme';

export const Separator = ({ label = 'OR' }: { label?: string }) => (
  <View style={styles.row}>
    <View style={styles.line} />
    <Text style={styles.text}>{label}</Text>
    <View style={styles.line} />
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  line: { flex: 1, height: 1, backgroundColor: colors.muted },
  text: { ...typography.caption, color: colors.muted },
});
```

- [ ] **Step 3: Commit**

```bash
git add components/ui/Badge.tsx components/ui/Separator.tsx
git commit -m "feat: add Badge and Separator UI components"
```

---

## Chunk 4: Auth Flow

### Task 12: Root layout with auth guard

**Files:**
- Modify: `app/_layout.tsx`

- [ ] **Step 1: Rewrite root layout**

```typescript
// app/_layout.tsx
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useRouter, useSegments } from 'expo-router';
import { supabase } from '@/lib/supabase/client';
import type { Session } from '@supabase/supabase-js';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = { anchor: '(tabs)' };

const RootLayout = () => {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const router = useRouter();
  const segments = useSegments();

  const [fontsLoaded] = useFonts({
    'Urbanist-Regular': require('@expo-google-fonts/urbanist/Urbanist_400Regular.ttf'),
    'Urbanist-Bold': require('@expo-google-fonts/urbanist/Urbanist_700Bold.ttf'),
    'Urbanist-ExtraBoldItalic': require('@expo-google-fonts/urbanist/Urbanist_800ExtraBold_Italic.ttf'),
    'Kanit-Bold': require('@expo-google-fonts/kanit/Kanit_700Bold.ttf'),
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!fontsLoaded || session === undefined) return;
    SplashScreen.hideAsync();

    const inAuthGroup = segments[0] === '(auth)';
    if (!session && !inAuthGroup) {
      router.replace('/(auth)');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, fontsLoaded, segments]);

  if (!fontsLoaded || session === undefined) return null;

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="posts/[id]" options={{ presentation: 'card', headerShown: true, title: 'Post' }} />
        <Stack.Screen name="view/[id]" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="dark" />
    </>
  );
};

export default RootLayout;
```

- [ ] **Step 2: Create auth group layout**

```typescript
// app/(auth)/_layout.tsx
import { Stack } from 'expo-router';

const AuthLayout = () => (
  <Stack screenOptions={{ headerShown: false }} />
);

export default AuthLayout;
```

- [ ] **Step 3: Commit**

```bash
git add app/_layout.tsx app/(auth)/_layout.tsx
git commit -m "feat: add auth guard and font loading to root layout"
```

---

### Task 13: LoginScreen

**Files:**
- Create: `app/(auth)/index.tsx`

Source reference: `../Vue version/src/pages/introPage/IntroPage.tsx`

- [ ] **Step 1: Write LoginScreen**

```typescript
// app/(auth)/index.tsx
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { Link } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Separator } from '@/components/ui/Separator';
import { colors, spacing, typography } from '@/constants/theme';
import { login } from '@/lib/api/auth';

type FormData = { email: string; password: string };

const LoginScreen = () => {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>();

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await login(data.email, data.password);
      // Auth state listener in _layout.tsx handles navigation
    } catch (e: unknown) {
      Alert.alert('Login failed', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>BLANC</Text>
        <Text style={styles.heading}>Welcome back</Text>

        <View style={styles.form}>
          <Controller
            control={control}
            name="email"
            rules={{ required: 'Email is required', pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' } }}
            render={({ field: { onChange, value } }) => (
              <Input label="Email" placeholder="your@email.com" value={value} onChangeText={onChange}
                keyboardType="email-address" autoCapitalize="none" error={errors.email?.message} />
            )}
          />
          <Controller
            control={control}
            name="password"
            rules={{ required: 'Password is required' }}
            render={({ field: { onChange, value } }) => (
              <Input label="Password" placeholder="••••••••" value={value} onChangeText={onChange}
                secureTextEntry error={errors.password?.message} />
            )}
          />

          <Link href="/(auth)/forgot-password" style={styles.forgotLink}>
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Link>

          <Button label="Sign In" onPress={handleSubmit(onSubmit)} loading={loading} />

          <Separator />

          <Link href="/(auth)/register" asChild>
            <Button label="Create Account" variant="ghost" />
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: spacing.md, justifyContent: 'center', gap: spacing.lg },
  logo: { ...typography.heading1, color: colors.primary, textAlign: 'center' },
  heading: { ...typography.heading2, color: colors.foreground, textAlign: 'center' },
  form: { gap: spacing.md },
  forgotLink: { alignSelf: 'flex-end' },
  forgotText: { ...typography.caption, color: colors.primary },
});

export default LoginScreen;
```

- [ ] **Step 2: Manual test — start Expo and verify login screen renders**

Run: `npx expo start`
Expected: Login screen shows with email/password fields and Sign In button

- [ ] **Step 3: Commit**

```bash
git add app/(auth)/index.tsx
git commit -m "feat: add LoginScreen"
```

---

### Task 14: RegisterScreen and ForgotPasswordScreen

**Files:**
- Create: `app/(auth)/register.tsx`
- Create: `app/(auth)/forgot-password.tsx`

Source reference: `../Vue version/src/pages/registerPage/Register.tsx`, `ForgotPasswordPage/ForgotPasswordPage.tsx`

- [ ] **Step 1: RegisterScreen**

```typescript
// app/(auth)/register.tsx
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { Link } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, spacing, typography } from '@/constants/theme';
import { register } from '@/lib/api/auth';

type FormData = { displayName: string; email: string; password: string; confirmPassword: string };

const RegisterScreen = () => {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit, watch, formState: { errors } } = useForm<FormData>();
  const password = watch('password');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await register(data.email, data.password, data.displayName);
    } catch (e: unknown) {
      Alert.alert('Registration failed', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>BLANC</Text>
        <Text style={styles.heading}>Create account</Text>

        <View style={styles.form}>
          <Controller control={control} name="displayName"
            rules={{ required: 'Display name is required', minLength: { value: 2, message: 'Min 2 characters' } }}
            render={({ field: { onChange, value } }) => (
              <Input label="Display name" placeholder="Your name" value={value} onChangeText={onChange} error={errors.displayName?.message} />
            )}
          />
          <Controller control={control} name="email"
            rules={{ required: 'Email is required', pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' } }}
            render={({ field: { onChange, value } }) => (
              <Input label="Email" placeholder="your@email.com" value={value} onChangeText={onChange}
                keyboardType="email-address" autoCapitalize="none" error={errors.email?.message} />
            )}
          />
          <Controller control={control} name="password"
            rules={{ required: 'Password is required', minLength: { value: 8, message: 'Min 8 characters' } }}
            render={({ field: { onChange, value } }) => (
              <Input label="Password" placeholder="••••••••" value={value} onChangeText={onChange} secureTextEntry error={errors.password?.message} />
            )}
          />
          <Controller control={control} name="confirmPassword"
            rules={{ required: 'Please confirm your password', validate: v => v === password || 'Passwords do not match' }}
            render={({ field: { onChange, value } }) => (
              <Input label="Confirm password" placeholder="••••••••" value={value} onChangeText={onChange} secureTextEntry error={errors.confirmPassword?.message} />
            )}
          />

          <Button label="Create Account" onPress={handleSubmit(onSubmit)} loading={loading} />

          <Link href="/(auth)" asChild>
            <Button label="Back to Sign In" variant="ghost" />
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: spacing.md, justifyContent: 'center', gap: spacing.lg },
  logo: { ...typography.heading1, color: colors.primary, textAlign: 'center' },
  heading: { ...typography.heading2, color: colors.foreground, textAlign: 'center' },
  form: { gap: spacing.md },
});

export default RegisterScreen;
```

- [ ] **Step 2: ForgotPasswordScreen**

```typescript
// app/(auth)/forgot-password.tsx
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, spacing, typography } from '@/constants/theme';
import { forgotPassword } from '@/lib/api/auth';

type FormData = { email: string };

const ForgotPasswordScreen = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const router = useRouter();
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>();

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await forgotPassword(data.email);
      setSent(true);
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Reset password</Text>

        {sent ? (
          <View style={styles.form}>
            <Text style={styles.body}>Check your inbox — a reset link has been sent.</Text>
            <Button label="Back to Sign In" onPress={() => router.replace('/(auth)')} />
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.body}>Enter your email and we'll send you a reset link.</Text>
            <Controller control={control} name="email"
              rules={{ required: 'Email is required', pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' } }}
              render={({ field: { onChange, value } }) => (
                <Input label="Email" placeholder="your@email.com" value={value} onChangeText={onChange}
                  keyboardType="email-address" autoCapitalize="none" error={errors.email?.message} />
              )}
            />
            <Button label="Send reset link" onPress={handleSubmit(onSubmit)} loading={loading} />
            <Button label="Back to Sign In" variant="ghost" onPress={() => router.back()} />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: spacing.md, justifyContent: 'center', gap: spacing.lg },
  heading: { ...typography.heading2, color: colors.foreground },
  body: { ...typography.body, color: colors.muted },
  form: { gap: spacing.md },
});

export default ForgotPasswordScreen;
```

- [ ] **Step 3: Commit**

```bash
git add app/(auth)/register.tsx app/(auth)/forgot-password.tsx
git commit -m "feat: add RegisterScreen and ForgotPasswordScreen"
```

---

## Chunk 5: Tab Navigation & Core Screens

### Task 15: Tab bar layout

**Files:**
- Modify: `app/(tabs)/_layout.tsx`

Source reference: `design-system.md` — Tab Bar section

- [ ] **Step 1: Rewrite tab layout with design system colours**

```typescript
// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '@/constants/theme';

type TabIconProps = { name: keyof typeof Ionicons.glyphMap; focused: boolean };

const TabIcon = ({ name, focused }: TabIconProps) => (
  <View style={[styles.iconWrapper, focused && styles.iconActive]}>
    <Ionicons name={name} size={24} color={colors.onDark} />
  </View>
);

const TabLayout = () => (
  <Tabs
    screenOptions={{
      headerShown: false,
      tabBarStyle: styles.tabBar,
      tabBarShowLabel: false,
    }}
  >
    <Tabs.Screen
      name="index"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="add-circle-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'Create',
      }}
    />
    <Tabs.Screen
      name="posts"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="images-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'My Posts',
      }}
    />
    <Tabs.Screen
      name="wallet"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="wallet-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'Wallet',
      }}
    />
    <Tabs.Screen
      name="profile"
      options={{
        tabBarIcon: ({ focused }) => <TabIcon name="person-outline" focused={focused} />,
        tabBarAccessibilityLabel: 'Profile',
      }}
    />
  </Tabs>
);

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.tabBar,
    borderTopWidth: 0,
    height: 72,
    paddingBottom: spacing.sm,
    paddingTop: spacing.sm,
  },
  iconWrapper: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  iconActive: {
    backgroundColor: colors.tabIconActive,
  },
});

export default TabLayout;
```

- [ ] **Step 2: Commit**

```bash
git add app/(tabs)/_layout.tsx
git commit -m "feat: style tab bar with design system tokens"
```

---

### Task 16: PostsScreen

**Files:**
- Create: `app/(tabs)/posts.tsx`

Source reference: `../Vue version/src/pages/PostsPage/PostsPage.tsx`

- [ ] **Step 1: Write PostsScreen**

```typescript
// app/(tabs)/posts.tsx
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PostBox } from '@/components/ui/PostBox';
import { colors, spacing, typography } from '@/constants/theme';
import { getMyPosts } from '@/lib/api/posts';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

const PostsScreen = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchPosts = useCallback(async () => {
    try {
      const data = await getMyPosts();
      setPosts(data);
    } catch {
      // Error shown via empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const onRefresh = () => { setRefreshing(true); fetchPosts(); };

  if (loading) {
    return <View style={styles.center}><Text style={styles.empty}>Loading...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Posts</Text>
      <FlatList
        data={posts}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <PostBox post={item} onPress={() => router.push(`/posts/${item.id}`)} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.empty}>No posts yet. Create your first one!</Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  heading: { ...typography.heading2, color: colors.foreground, padding: spacing.md },
  list: { padding: spacing.md, paddingTop: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  empty: { ...typography.body, color: colors.muted, textAlign: 'center' },
});

export default PostsScreen;
```

- [ ] **Step 2: Commit**

```bash
git add app/(tabs)/posts.tsx
git commit -m "feat: add PostsScreen"
```

---

### Task 17: PostDetailScreen

**Files:**
- Create: `app/posts/[id].tsx`

Source reference: `../Vue version/src/pages/PostPage/PostPage.tsx`

- [ ] **Step 1: Write PostDetailScreen**

```typescript
// app/posts/[id].tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { colors, spacing, typography } from '@/constants/theme';
import { getPostById, deletePost, renewPost } from '@/lib/api/posts';
import { shortenUrl } from '@/lib/utils/shortenUrl';
import { shareToWhatsApp, shareToTelegram, shareToTwitter, globalShare } from '@/lib/utils/socialShare';
import { formatPrice } from '@/lib/utils/formatPrice';
import { getTimeRemaining, isExpired } from '@/lib/utils/calculateExpiry';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

const PostDetailScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [timeLeft, setTimeLeft] = useState('');
  const [shortLink, setShortLink] = useState('');
  const [loading, setLoading] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  const fetchPost = useCallback(async () => {
    if (!id) return;
    const data = await getPostById(id);
    setPost(data);
    if (data) {
      const link = `${process.env.EXPO_PUBLIC_APP_URL}/view/${data.id}`;
      const shortened = await shortenUrl(link);
      setShortLink(shortened);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchPost(); }, [fetchPost]);

  useEffect(() => {
    if (!post) return;
    const update = () => setTimeLeft(getTimeRemaining(post.expires_at));
    update();
    timerRef.current = setInterval(update, 60_000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [post]);

  const handleDelete = () => {
    Alert.alert('Delete post', 'Are you sure? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await deletePost(id!);
          router.back();
        },
      },
    ]);
  };

  const handleRenew = async () => {
    await renewPost(id!);
    await fetchPost();
  };

  if (loading || !post) {
    return <View style={styles.center}><Text style={styles.empty}>{loading ? 'Loading...' : 'Post not found'}</Text></View>;
  }

  const expired = isExpired(post.expires_at);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <Badge status={expired ? 'expired' : 'active'} />
        <Text style={styles.timer}>{timeLeft}</Text>
      </View>

      <Text style={styles.title}>{post.title}</Text>
      <Text style={styles.price}>{formatPrice(post.price)}</Text>

      <View style={styles.stats}>
        <Text style={styles.stat}>{post.view_count} views</Text>
        <Text style={styles.stat}>{post.paid_view_count} paid</Text>
      </View>

      {shortLink ? (
        <View style={styles.linkRow}>
          <Text style={styles.link} numberOfLines={1}>{shortLink}</Text>
          <Button label="Copy" variant="ghost" onPress={() => Clipboard.setStringAsync(shortLink)} style={styles.copyBtn} />
        </View>
      ) : null}

      <View style={styles.shareRow}>
        <Button label="WhatsApp" variant="dark" onPress={() => shareToWhatsApp(shortLink)} style={styles.shareBtn} />
        <Button label="Telegram" variant="dark" onPress={() => shareToTelegram(shortLink)} style={styles.shareBtn} />
        <Button label="Twitter" variant="dark" onPress={() => shareToTwitter(shortLink)} style={styles.shareBtn} />
        <Button label="Share" onPress={() => globalShare(shortLink)} style={styles.shareBtn} />
      </View>

      {expired && <Button label="Renew for 24h" onPress={handleRenew} />}
      <Button label="Delete post" variant="ghost" onPress={handleDelete} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { ...typography.body, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timer: { ...typography.caption, color: colors.muted },
  title: { ...typography.heading2, color: colors.foreground },
  price: { ...typography.bodyBold, color: colors.primary },
  stats: { flexDirection: 'row', gap: spacing.lg },
  stat: { ...typography.caption, color: colors.muted },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: 12, padding: spacing.sm },
  link: { flex: 1, ...typography.caption, color: colors.foreground },
  copyBtn: { width: 'auto', height: 36, paddingHorizontal: spacing.md },
  shareRow: { gap: spacing.sm },
  shareBtn: {},
});

export default PostDetailScreen;
```

- [ ] **Step 2: Commit**

```bash
git add app/posts/[id].tsx
git commit -m "feat: add PostDetailScreen with share and timer"
```

---

## Chunk 6: Wallet & Profile Screens

### Task 18: WalletScreen

**Files:**
- Create: `app/(tabs)/wallet.tsx`

Source reference: `../Vue version/src/pages/walletPage/WalletPage.tsx`

- [ ] **Step 1: Write WalletScreen**

```typescript
// app/(tabs)/wallet.tsx
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/constants/theme';
import { getWallet } from '@/lib/api/wallets';
import { getMyTransactions } from '@/lib/api/transactions';
import { getMyPayouts, requestPayout } from '@/lib/api/payouts';
import { formatPrice } from '@/lib/utils/formatPrice';
import { formatDate } from '@/lib/utils/formatDate';
import type { Database } from '@/lib/types/database.types';

type Transaction = Database['public']['Tables']['transactions']['Row'];
type Payout = Database['public']['Tables']['payouts']['Row'];

const WalletScreen = () => {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [payoutLoading, setPayoutLoading] = useState(false);

  const fetchData = useCallback(async () => {
    const [wallet, txns, pays] = await Promise.all([getWallet(), getMyTransactions(), getMyPayouts()]);
    setBalance(wallet?.balance ?? 0);
    setTransactions(txns);
    setPayouts(pays);
    setRefreshing(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePayout = () => {
    if (balance < 20) {
      Alert.alert('Insufficient balance', 'Minimum payout amount is $20');
      return;
    }
    Alert.alert('Request payout', `Withdraw ${formatPrice(balance)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setPayoutLoading(true);
          try {
            await requestPayout(balance);
            await fetchData();
          } catch (e: unknown) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Try again');
          } finally {
            setPayoutLoading(false);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={colors.primary} />}
    >
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available balance</Text>
        <Text style={styles.balanceAmount}>{formatPrice(balance)}</Text>
        <Button label="Request payout" onPress={handlePayout} loading={payoutLoading} disabled={balance < 20} />
      </View>

      <Text style={styles.sectionTitle}>Transactions</Text>
      {transactions.length === 0
        ? <Text style={styles.empty}>No transactions yet</Text>
        : transactions.map(tx => (
          <View key={tx.id} style={styles.row}>
            <Text style={styles.rowDate}>{formatDate(tx.created_at)}</Text>
            <Text style={styles.rowAmount}>{formatPrice(tx.net_amount)}</Text>
          </View>
        ))
      }

      <Text style={styles.sectionTitle}>Payouts</Text>
      {payouts.length === 0
        ? <Text style={styles.empty}>No payouts yet</Text>
        : payouts.map(p => (
          <View key={p.id} style={styles.row}>
            <Text style={styles.rowDate}>{formatDate(p.created_at)}</Text>
            <Text style={styles.rowAmount}>{formatPrice(p.amount)}</Text>
            <Badge status={p.status} />
          </View>
        ))
      }
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  balanceCard: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.lg, gap: spacing.md, alignItems: 'center' },
  balanceLabel: { ...typography.caption, color: colors.muted },
  balanceAmount: { ...typography.price, color: colors.foreground },
  sectionTitle: { ...typography.heading3, color: colors.foreground, marginTop: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowDate: { ...typography.caption, color: colors.muted, flex: 1 },
  rowAmount: { ...typography.bodyBold, color: colors.foreground },
  empty: { ...typography.body, color: colors.muted },
});

export default WalletScreen;
```

- [ ] **Step 2: Commit**

```bash
git add app/(tabs)/wallet.tsx
git commit -m "feat: add WalletScreen with balance and payout"
```

---

### Task 19: ProfileScreen

**Files:**
- Create: `app/(tabs)/profile.tsx`

Source reference: `../Vue version/src/pages/profilePage/ProfilePage.tsx`

- [ ] **Step 1: Write ProfileScreen**

```typescript
// app/(tabs)/profile.tsx
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/constants/theme';
import { getProfile } from '@/lib/api/profiles';
import { logout, deleteAccount } from '@/lib/api/auth';
import type { Database } from '@/lib/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

const ProfileScreen = () => {
  const [profile, setProfile] = useState<Profile | null>(null);

  const fetchProfile = useCallback(async () => {
    const data = await getProfile();
    setProfile(data);
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', onPress: () => logout() },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert('Delete account', 'This will permanently delete your account and all data. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete permanently', style: 'destructive',
        onPress: async () => {
          try {
            await deleteAccount();
          } catch (e: unknown) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Please try again');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Profile</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Display name</Text>
        <Text style={styles.value}>{profile?.display_name ?? '—'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Bank account (IBAN)</Text>
        <Text style={styles.value}>{profile?.iban ?? 'Not set'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>SWIFT</Text>
        <Text style={styles.value}>{profile?.swift ?? 'Not set'}</Text>
      </View>

      {/* TODO Task 20: Add BankInfoModal trigger here */}

      <View style={styles.divider} />

      <Button label="Sign out" variant="ghost" onPress={handleLogout} />
      <Button label="Delete account" variant="ghost" onPress={handleDeleteAccount} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  heading: { ...typography.heading2, color: colors.foreground },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, gap: spacing.xs },
  label: { ...typography.micro, color: colors.muted },
  value: { ...typography.body, color: colors.foreground },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
});

export default ProfileScreen;
```

- [ ] **Step 2: Commit**

```bash
git add app/(tabs)/profile.tsx
git commit -m "feat: add ProfileScreen (basic, without modals)"
```

---

### Task 20: Bank info modal

**Files:**
- Create: `components/modals/BankInfoModal.tsx`

Source reference: `../Vue version/src/components/Organisms/o-bank-info-popup/`

- [ ] **Step 1: Write BankInfoModal**

```typescript
// components/modals/BankInfoModal.tsx
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, spacing, typography } from '@/constants/theme';
import { updateProfile } from '@/lib/api/profiles';

type FormData = { iban: string; swift: string; bic: string };

interface BankInfoModalProps {
  visible: boolean;
  initialValues?: Partial<FormData>;
  onClose: () => void;
  onSaved: () => void;
}

export const BankInfoModal = ({ visible, initialValues, onClose, onSaved }: BankInfoModalProps) => {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({ defaultValues: initialValues });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await updateProfile(data);
      onSaved();
      onClose();
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          <Text style={styles.title}>Bank account</Text>
          <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
            <Text style={styles.close}>Done</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Controller control={control} name="iban"
            rules={{ required: 'IBAN is required' }}
            render={({ field: { onChange, value } }) => (
              <Input label="IBAN" placeholder="DE89 3704 0044 0532 0130 00" value={value} onChangeText={onChange}
                autoCapitalize="characters" error={errors.iban?.message} />
            )}
          />
          <Controller control={control} name="swift"
            rules={{ required: 'SWIFT/BIC is required' }}
            render={({ field: { onChange, value } }) => (
              <Input label="SWIFT / BIC" placeholder="COBADEFFXXX" value={value} onChangeText={onChange}
                autoCapitalize="characters" error={errors.swift?.message} />
            )}
          />
          <Controller control={control} name="bic"
            rules={{ required: 'BIC is required' }}
            render={({ field: { onChange, value } }) => (
              <Input label="BIC" placeholder="COBADEFFXXX" value={value} onChangeText={onChange}
                autoCapitalize="characters" error={errors.bic?.message} />
            )}
          />

          <Button label="Save" onPress={handleSubmit(onSubmit)} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { ...typography.heading3, color: colors.foreground },
  close: { ...typography.bodyBold, color: colors.primary },
  content: { padding: spacing.md, gap: spacing.md },
});
```

- [ ] **Step 2: Wire modal into ProfileScreen**

In `app/(tabs)/profile.tsx`, add:
```typescript
// At the top, add:
import { BankInfoModal } from '@/components/modals/BankInfoModal';

// Add state:
const [bankModalVisible, setBankModalVisible] = useState(false);

// Replace the TODO comment with:
<Button label="Edit bank details" variant="ghost" onPress={() => setBankModalVisible(true)} />

// Add modal at the bottom of the JSX (before closing ScrollView tag):
<BankInfoModal
  visible={bankModalVisible}
  initialValues={{ iban: profile?.iban ?? '', swift: profile?.swift ?? '', bic: profile?.bic ?? '' }}
  onClose={() => setBankModalVisible(false)}
  onSaved={fetchProfile}
/>
```

- [ ] **Step 3: Commit**

```bash
git add components/modals/BankInfoModal.tsx app/(tabs)/profile.tsx
git commit -m "feat: add BankInfoModal and wire into ProfileScreen"
```

---

## Chunk 7: MainScreen (Upload & Share)

### Task 21: MainScreen — upload flow

**Files:**
- Modify: `app/(tabs)/index.tsx`

Source reference: `../Vue version/src/pages/mainPage/MainPage.tsx`

> **Note:** The original uses canvas-based image blur. In React Native, use `expo-image-manipulator` for compression and a server-side or pre-generated blurred preview. The share card (1080×1920) generation should be done via a Supabase Edge Function — stub it here with a placeholder upload.

- [ ] **Step 1: Write MainScreen — Step 1 (upload + price)**

```typescript
// app/(tabs)/index.tsx
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { supabase } from '@/lib/supabase/client';
import { createPost } from '@/lib/api/posts';
import { shortenUrl } from '@/lib/utils/shortenUrl';
import { shareToWhatsApp, shareToTelegram, shareToTwitter, globalShare } from '@/lib/utils/socialShare';
import * as Clipboard from 'expo-clipboard';

type Step = 'upload' | 'share';
type FormData = { title: string; price: string; is_adult: boolean };

const ACCEPTED_TYPES = ['image', 'video'] as const;

const MainScreen = () => {
  const [step, setStep] = useState<Step>('upload');
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [shortLink, setShortLink] = useState('');

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    defaultValues: { is_adult: false },
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 1,
    });
    if (!result.canceled && result.assets[0]) {
      let uri = result.assets[0].uri;
      const mime = result.assets[0].mimeType ?? 'image/jpeg';
      // Compress images to max 1MB
      if (mime.startsWith('image/')) {
        const compressed = await ImageManipulator.manipulateAsync(uri, [], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
        uri = compressed.uri;
      }
      setFileUri(uri);
      setMimeType(mime);
    }
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/plain'],
    });
    if (!result.canceled && result.assets[0]) {
      setFileUri(result.assets[0].uri);
      setMimeType(result.assets[0].mimeType ?? 'application/octet-stream');
    }
  };

  const uploadFile = async (uri: string, bucket: string, path: string): Promise<string> => {
    const response = await fetch(uri);
    const blob = await response.blob();
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob);
    });
    const { error } = await supabase.storage.from(bucket).upload(path, arrayBuffer, { contentType: mimeType });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  };

  const onSubmit = async (data: FormData) => {
    if (!fileUri) { Alert.alert('Please select a file'); return; }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const timestamp = Date.now();
      const ext = mimeType.split('/')[1] ?? 'bin';
      const filePath = `${user.id}/${timestamp}.${ext}`;
      const previewPath = `${user.id}/${timestamp}_preview.jpg`;

      // Upload main file to private bucket
      const fileUrl = await uploadFile(fileUri, 'posts', filePath);

      // For images: use same file as preview (blurred via Edge Function on view)
      // For other types: use a placeholder icon URL
      const previewUrl = mimeType.startsWith('image/')
        ? await uploadFile(fileUri, 'previews', previewPath)
        : `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/previews/placeholder.jpg`;

      // Share card generation is stubbed — Edge Function generates it async
      const shareCardUrl = previewUrl;

      const post = await createPost({
        title: data.title,
        price: parseFloat(data.price),
        is_adult: data.is_adult,
        file_url: fileUrl,
        preview_url: previewUrl,
        share_card_url: shareCardUrl,
      });

      const link = `${process.env.EXPO_PUBLIC_APP_URL}/view/${post.id}`;
      const shortened = await shortenUrl(link);
      setShortLink(shortened);
      setStep('share');
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const resetFlow = () => {
    setStep('upload');
    setFileUri(null);
    setShortLink('');
  };

  if (step === 'share') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Your link is ready!</Text>
        <View style={styles.linkRow}>
          <Text style={styles.link} numberOfLines={1}>{shortLink}</Text>
          <Button label="Copy" variant="ghost" onPress={() => Clipboard.setStringAsync(shortLink)} style={styles.copyBtn} />
        </View>
        <Button label="WhatsApp" variant="dark" onPress={() => shareToWhatsApp(shortLink)} />
        <Button label="Telegram" variant="dark" onPress={() => shareToTelegram(shortLink)} />
        <Button label="Twitter" variant="dark" onPress={() => shareToTwitter(shortLink)} />
        <Button label="Share" onPress={() => globalShare(shortLink)} />
        <Button label="Create another" variant="ghost" onPress={resetFlow} />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Create post</Text>

        <TouchableOpacity style={styles.uploadArea} onPress={pickImage}
          accessibilityRole="button" accessibilityLabel="Select file">
          {fileUri
            ? <Text style={styles.uploadedText}>File selected ✓</Text>
            : <>
                <Ionicons name="cloud-upload-outline" size={48} color={colors.muted} />
                <Text style={styles.uploadText}>Tap to select image or video</Text>
              </>
          }
        </TouchableOpacity>

        <Button label="Or pick a document" variant="ghost" onPress={pickDocument} />

        <Controller control={control} name="title"
          rules={{ required: 'Title is required' }}
          render={({ field: { onChange, value } }) => (
            <Input label="Title" placeholder="What's inside?" value={value} onChangeText={onChange} error={errors.title?.message} />
          )}
        />

        <Controller control={control} name="price"
          rules={{
            required: 'Price is required',
            validate: v => parseFloat(v) > 0 || 'Price must be greater than 0',
          }}
          render={({ field: { onChange, value } }) => (
            <Input label="Price (USD)" placeholder="9.99" value={value} onChangeText={onChange}
              keyboardType="decimal-pad" error={errors.price?.message} />
          )}
        />

        <Button label="Publish" onPress={handleSubmit(onSubmit)} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  heading: { ...typography.heading2, color: colors.foreground },
  uploadArea: {
    height: 260,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  uploadText: { ...typography.body, color: colors.muted },
  uploadedText: { ...typography.bodyBold, color: colors.success },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: 12, padding: spacing.sm },
  link: { flex: 1, ...typography.caption, color: colors.foreground },
  copyBtn: { width: 'auto', height: 36, paddingHorizontal: spacing.md },
});

export default MainScreen;
```

- [ ] **Step 2: Commit**

```bash
git add app/(tabs)/index.tsx
git commit -m "feat: add MainScreen with upload and share flow"
```

---

## Chunk 8: ViewEntryScreen (Public)

### Task 22: ViewEntryScreen

**Files:**
- Create: `app/view/[id].tsx`

Source reference: `../Vue version/src/pages/ViewEntry.tsx`

> **Security note:** Payment is handled via Supabase Edge Function. The app only calls the Edge Function — never the Stripe API directly. The `STRIPE_SECRET_KEY` must never appear in React Native code.

- [ ] **Step 1: Write ViewEntryScreen**

```typescript
// app/view/[id].tsx
import { useEffect, useState } from 'react';
import { Alert, Image, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { Button } from '@/components/ui/Button';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { getPostById } from '@/lib/api/posts';
import { checkPurchase } from '@/lib/api/purchases';
import { supabase } from '@/lib/supabase/client';
import { formatPrice } from '@/lib/utils/formatPrice';
import { isExpired } from '@/lib/utils/calculateExpiry';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

const ViewEntryContent = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [ageVerified, setAgeVerified] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  useEffect(() => {
    const init = async () => {
      if (!id) return;
      const [data, purchased] = await Promise.all([getPostById(id), checkPurchase(id)]);
      setPost(data);
      setHasPurchased(purchased);
      setLoading(false);
    };
    init();
  }, [id]);

  const handlePayment = async () => {
    if (!post) return;
    setPaymentLoading(true);
    try {
      // Call Edge Function to create Stripe payment intent
      const { data, error } = await supabase.functions.invoke('create-payment-intent', {
        body: { postId: post.id, amount: Math.round(post.price * 100) },
      });
      if (error) throw new Error(error.message);

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'Blanc',
        paymentIntentClientSecret: data.clientSecret,
      });
      if (initError) throw new Error(initError.message);

      const { error: presentError } = await presentPaymentSheet();
      if (presentError) {
        if (presentError.code !== 'Canceled') throw new Error(presentError.message);
        return;
      }

      setHasPurchased(true);
    } catch (e: unknown) {
      Alert.alert('Payment failed', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) return <View style={styles.center}><Text style={styles.empty}>Loading...</Text></View>;
  if (!post) return <View style={styles.center}><Text style={styles.empty}>Content not found</Text></View>;
  if (isExpired(post.expires_at)) return <View style={styles.center}><Text style={styles.empty}>This content has expired</Text></View>;

  // 18+ age gate
  if (post.is_adult && !ageVerified) {
    return (
      <Modal visible transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.ageCard}>
            <Text style={styles.ageTitle}>18+ Content</Text>
            <Text style={styles.ageBody}>This content is intended for adults only. You must be 18 or older to view it.</Text>
            <Button label="I am 18 or older" onPress={() => setAgeVerified(true)} />
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.previewWrapper}>
        <Image
          source={{ uri: post.preview_url }}
          style={styles.preview}
          blurRadius={hasPurchased ? 0 : 40}
          resizeMode="cover"
          accessibilityLabel={hasPurchased ? post.title : 'Blurred preview'}
        />
        {!hasPurchased && (
          <View style={styles.previewOverlay}>
            <Text style={styles.previewHint}>Pay to unlock</Text>
          </View>
        )}
      </View>

      <Text style={styles.title}>{post.title}</Text>

      {hasPurchased
        ? <Text style={styles.unlocked}>Content unlocked! Download via the link above.</Text>
        : (
          <View style={styles.paySection}>
            <Text style={styles.price}>{formatPrice(post.price)}</Text>
            <Button label={`Unlock for ${formatPrice(post.price)}`} onPress={handlePayment} loading={paymentLoading} />
          </View>
        )
      }
    </ScrollView>
  );
};

const ViewEntryScreen = () => (
  <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY!}>
    <ViewEntryContent />
  </StripeProvider>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { gap: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  empty: { ...typography.body, color: colors.muted, textAlign: 'center' },
  previewWrapper: { height: 400, overflow: 'hidden', position: 'relative' },
  preview: { width: '100%', height: '100%' },
  previewOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'flex-end', padding: spacing.lg },
  previewHint: { ...typography.bodyBold, color: colors.onDark },
  title: { ...typography.heading2, color: colors.foreground, paddingHorizontal: spacing.md },
  paySection: { padding: spacing.md, gap: spacing.md, alignItems: 'center' },
  price: { ...typography.price, color: colors.primary },
  unlocked: { ...typography.body, color: colors.success, paddingHorizontal: spacing.md },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  ageCard: { backgroundColor: colors.background, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md, width: '100%' },
  ageTitle: { ...typography.heading2, color: colors.foreground, textAlign: 'center' },
  ageBody: { ...typography.body, color: colors.muted, textAlign: 'center' },
});

export default ViewEntryScreen;
```

- [ ] **Step 2: Add Stripe publishable key to .env.local**

```
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_STRIPE_KEY
EXPO_PUBLIC_APP_URL=https://yourapp.com
```

- [ ] **Step 3: Commit**

```bash
git add app/view/[id].tsx
git commit -m "feat: add ViewEntryScreen with Stripe payment and age gate"
```

---

## Chunk 9: Cleanup & Verification

### Task 23: Remove Expo template files

**Files:**
- Delete or clear: `app/(tabs)/explore.tsx`
- Delete or clear: `app/modal.tsx`
- Clear: `components/` default Expo files that are no longer needed

- [ ] **Step 1: Remove unused explore screen and modal**

```bash
rm app/(tabs)/explore.tsx app/modal.tsx
rm components/hello-wave.tsx components/parallax-scroll-view.tsx components/external-link.tsx
```

- [ ] **Step 2: TypeScript check**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 3: Final commit**

```bash
git add -u
git commit -m "chore: remove Expo template placeholder files"
```

---

### Task 24: Environment and app.json config

- [ ] **Step 1: Add env vars to app.json extra**

In `app.json`, the `extra` section already exists. Add Stripe scheme for deep linking:
```json
"scheme": "blanc",
"plugins": [
  "expo-router",
  "@stripe/stripe-react-native",
  ...
]
```

- [ ] **Step 2: Verify Expo start**

Run: `npx expo start`
Verify: No critical import errors on startup

- [ ] **Step 3: Final project commit**

```bash
git add app.json
git commit -m "chore: configure Stripe plugin in app.json"
```

---

## Notes for executor

1. **Supabase project**: Create a Supabase project first and fill in `.env.local` before testing any screen beyond auth
2. **Stripe**: Use test keys during development. Never commit real keys.
3. **Fonts**: `expo-google-fonts` requires the exact font file paths — verify font names match what's installed
4. **File upload**: The `FileReader` API may not be available in all RN environments — if upload fails, use `expo-file-system` `readAsStringAsync` with base64 encoding instead
5. **Share card generation**: Stubbed to use preview URL — implement the 1080×1920 card via a Supabase Edge Function as a follow-up task
6. **Google OAuth**: Not implemented in this plan — add `expo-auth-session` + Supabase OAuth as a follow-up
