# API Layer Conventions — Blanc

## File Organization

API data access layer functions are organized **by entity** in separate files under `lib/api/`:

```
lib/api/
├── auth.ts          # Auth helpers (login, logout, register, forgot-password, session)
├── profiles.ts      # User profile CRUD (display name, avatar, IBAN/SWIFT/BIC)
├── posts.ts         # Post CRUD (create, list, get by id, renew, expire)
├── purchases.ts     # Purchase records (Stripe payment confirmation, unlock check)
├── wallets.ts       # Wallet balance reads
├── transactions.ts  # Transaction history (earnings per post)
├── payouts.ts       # Payout requests (create, list, status)
└── require-auth.ts  # Auth guard helper
```

> **Refactor note**: These map 1:1 to the Firebase collections in the original Ionic project.
> Firebase collections: `users`, `posts`, `purchases`, `wallets`, `transactions`, `payouts`

---

## Naming Pattern

- **Entity files**: `{entity}.ts` (e.g., `profiles.ts`, `posts.ts`)
- **Workflow/domain**: `{domain}.ts` (e.g., `payouts.ts`, `transactions.ts`)
- **Utilities**: `{domain}-{purpose}.ts` (e.g., `auth-helpers.ts`)

---

## Standard Pattern

All API functions follow this pattern:

```typescript
import { supabase } from "@/lib/supabase/client";
import type { Database } from "@/lib/types/database.types";

type Entity = Database["public"]["Tables"]["entity_name"]["Row"];
type EntityInsert = Database["public"]["Tables"]["entity_name"]["Insert"];
type EntityUpdate = Database["public"]["Tables"]["entity_name"]["Update"];

/**
 * Get all entities (excluding soft-deleted)
 */
export async function getEntities(): Promise<Entity[]> {
  const { data, error } = await supabase
    .from("entity_name")
    .select("id, name, created_at") // explicit columns — never select('*')
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch entities: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Get single entity by ID — returns null if not found
 */
export async function getEntityById(id: string): Promise<Entity | null> {
  const { data, error } = await supabase
    .from("entity_name")
    .select("id, name, created_at")
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // not found
    throw new Error(`Failed to fetch entity: ${error.message}`);
  }

  return data;
}

/**
 * Create a new entity
 */
export async function createEntity(
  input: Omit<EntityInsert, "id" | "created_at" | "updated_at">
): Promise<Entity> {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("entity_name")
    .insert({ ...input, created_by: user.id })
    .select()
    .single();

  if (error) throw new Error(`Failed to create entity: ${error.message}`);

  return data;
}

/**
 * Update an existing entity
 */
export async function updateEntity(
  id: string,
  input: Partial<Omit<EntityUpdate, "id" | "created_at" | "created_by">>
): Promise<Entity> {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("entity_name")
    .update({ ...input, updated_by: user.id })
    .eq("id", id)
    .is("deleted_at", null)
    .select()
    .single();

  if (error) throw new Error(`Failed to update entity: ${error.message}`);

  return data;
}

/**
 * Soft delete an entity
 */
export async function deleteEntity(id: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("entity_name")
    .update({ deleted_at: new Date().toISOString(), updated_by: user.id })
    .eq("id", id);

  if (error) throw new Error(`Failed to delete entity: ${error.message}`);
}
```

---

## Entity-Specific Notes

### `posts.ts`
- Posts have a `expires_at` timestamp (24 hours from creation)
- Filter active posts: `.gt("expires_at", new Date().toISOString())`
- `renew` = update `expires_at` to `now() + 24h`
- `file_url` is a Supabase Storage URL (private bucket, signed URL required)
- `preview_url` is the blurred preview image (public bucket)
- `share_card_url` is the generated 1080×1920 PNG (public bucket)
- `is_adult` boolean for 18+ content gate

### `purchases.ts`
- Created by Supabase Edge Function after Stripe payment confirmation — **never** created client-side
- Check if a buyer has access: `.eq("post_id", postId).eq("buyer_id", user.id)`
- Public access check (no auth): pass `postId` + Stripe `session_id` to Edge Function

### `wallets.ts`
- One wallet per user — read-only from client
- Balance updated server-side after purchase confirmation (Edge Function)
- Platform fee: 15% deducted server-side

### `payouts.ts`
- Minimum payout amount: $20
- Status: `pending` | `processing` | `completed` | `rejected`
- Requires `profiles.iban`, `profiles.swift`, `profiles.bic` to be set before requesting

### `profiles.ts`
- Extended user data: `display_name`, `avatar_url`, `iban`, `swift`, `bic`
- Created automatically via DB trigger on `auth.users` insert
- `deleteAccount`: soft-delete profile + call Supabase Auth admin to delete user (Edge Function)

---

## Firebase → Supabase Migration Map

| Firebase pattern | Supabase equivalent |
|---|---|
| `collection('x').doc(id).get()` | `supabase.from('x').select(...).eq('id', id).single()` |
| `collection('x').where('uid', '==', uid)` | `supabase.from('x').select(...).eq('user_id', uid)` |
| `collection('x').onSnapshot(...)` | `supabase.channel(...).on('postgres_changes', ...)` |
| `doc.set(data)` | `supabase.from('x').insert(data)` |
| `doc.update(data)` | `supabase.from('x').update(data).eq('id', id)` |
| `doc.delete()` | Set `deleted_at` — do NOT hard delete |
| Firebase Auth `currentUser.uid` | `supabase.auth.getUser()` → `user.id` |
| Firebase custom claims (roles) | `profiles.role` column checked via RLS |
| Firebase Storage `getDownloadURL()` | `supabase.storage.from('bucket').createSignedUrl(path, 3600)` |
| Firebase Cloud Function (payment) | Supabase Edge Function |

---

## Key Principles

### 1. Type Safety
Always use generated types from `lib/types/database.types.ts`:
```typescript
type Profile = Database["public"]["Tables"]["profiles"]["Row"];
```
Regenerate after every schema change:
```bash
supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/types/database.types.ts
```

### 2. Soft Deletes
- **Never** hard-delete records
- Set `deleted_at` timestamp instead
- All read queries filter: `.is("deleted_at", null)`

### 3. Auth Check
- Always call `supabase.auth.getUser()` in mutating functions
- Throw immediately if no user — do not proceed
- RLS is the real enforcement layer; this is a developer-friendly early exit

### 4. Error Handling
- Catch all Supabase errors and throw clear messages
- Handle `PGRST116` (not found) separately — return `null`, not an error
- Never swallow errors silently

### 5. Client-Side Only (React Native)
- Use `supabase` client from `lib/supabase/client.ts` (anon key)
- Never use the service role key in the React Native app
- For privileged operations (payment confirmation, account deletion, payout processing), use Supabase Edge Functions

### 6. Realtime (replacing Firebase onSnapshot)
```typescript
const channel = supabase
  .channel('entity-changes')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'entity_name' },
    (payload) => { /* handle change */ }
  )
  .subscribe();

// Cleanup
return () => { supabase.removeChannel(channel); };
```
