# Design System — Blanc

Reference this document before building any UI component or screen.
Source of truth for colours, typography, spacing, and component patterns.

> **Refactor note**: This design system is being migrated from Ionic React + Firebase to React Native (Expo) + Supabase.
> Extracted from the original Ionic project CSS (`src/theme/`, `src/style/`, per-page CSS files).

---

## Component Style Convention

All React Native components use **arrow functions** assigned to `const`, never `function` declarations.

```ts
// ✓ Correct
const MyComponent = () => <View />;
export default MyComponent;

// ✓ Named export
export const MyComponent = () => <View />;

// ✓ Async data screen
const ProfileScreen = () => {
  const { data } = useProfile();
  return <View>{/* ... */}</View>;
};
export default ProfileScreen;

// ✗ Never
export default function MyComponent() { ... }
export function MyComponent() { ... }
```

---

## The Golden Rule

> **All colours via theme tokens — never raw hex values or hardcoded color strings.**

Forbidden:
```
color: '#6A2EFD'    backgroundColor: '#121212'    color: 'purple'
color: 'white'      backgroundColor: 'gray'
```

Required — use semantic tokens from the central theme file:
```
colors.background       colors.foreground
colors.card             colors.cardForeground
colors.muted            colors.mutedForeground
colors.primary          colors.primaryForeground
colors.destructive
colors.border
colors.surface
colors.tabBar
```

**Need a colour that has no token yet? → Add it to the theme file first, then use it.**

---

## Colour Tokens

Single source of truth: `constants/theme.ts`

### Brand Colours

| Token | Value | Usage |
|---|---|---|
| `colors.primary` | `#6A2EFD` | CTA buttons, active states, focus rings, checkbox |
| `colors.primaryDark` | `#4920B0` | Gradient start (dark purple) |
| `colors.gradientStart` | `#12C2E9` | Gradient start (cyan) |
| `colors.gradientEnd` | `#6A2EFD` | Gradient end (purple) |

### Backgrounds & Surfaces

| Token | Value | Usage |
|---|---|---|
| `colors.background` | `#FFFFFF` | Screen background (light) |
| `colors.backgroundDark` | `#121212` | Dark overlay backgrounds, price label |
| `colors.surface` | `#F4F4F4` | Input backgrounds, cards, upload area |
| `colors.tabBar` | `#282828` | Bottom tab bar background |
| `colors.tabIconActive` | `#5A41A0` | Active tab icon background |

### Text

| Token | Value | Usage |
|---|---|---|
| `colors.foreground` | `#000000` | Primary text |
| `colors.foregroundDark` | `#121212` | Dark mode primary text |
| `colors.muted` | `#ABABAB` | Separator text, secondary labels |
| `colors.onDark` | `#FFFFFF` | Text on dark backgrounds |

### Borders

| Token | Value | Usage |
|---|---|---|
| `colors.border` | `#CACACA` | Input borders, card outlines |

### Status Colours

| Token | Value | Usage |
|---|---|---|
| `colors.success` | `#2DD36F` | Success states, paid badge |
| `colors.warning` | `#FFC409` | Warning states |
| `colors.destructive` | `#EB445A` | Error states, delete actions |

### Gradient Overlay (Auth screen)

```ts
// Intro screen background overlay
linearGradient: ['rgba(132, 85, 246, 0.3)', '#121212']
// direction: top → bottom
```

---

## Typography

Primary font: **Urbanist** (all UI text, headings)  
Secondary font: **Kanit** (accent text, numeric displays)

Load via `expo-font` or `@expo-google-fonts/urbanist` + `@expo-google-fonts/kanit`.

| Style name | Size | Weight | Style | Usage |
|---|---|---|---|---|
| `heading1` | 32px | 900 | Italic + Uppercase | Brand headline (logo lockup) |
| `heading2` | 24px | 700 | Normal | Screen/section headings |
| `heading3` | 18px | 800 | Normal | Card titles, list headings |
| `bodyLarge` | 18px | 600 | Normal | Primary labels, form labels |
| `body` | 16px | 400 | Normal | Body text, descriptions |
| `bodyBold` | 16px | 700 | Normal | Emphasis within body |
| `caption` | 14px | 700 | Normal | Metadata, timestamps, small labels |
| `micro` | 12px | 700 | Normal | Fine print, checkbox labels |
| `price` | 42px | 700 | Normal | Price input display (Urbanist/Kanit) |

---

## Spacing & Layout

4pt grid extracted from original Ionic project.

| Token | Value | Usage |
|---|---|---|
| `spacing.xs` | 4 | Tight gaps, icon padding |
| `spacing.sm` | 8 | Inline gaps, icon + text |
| `spacing.md` | 16 | Card padding, screen horizontal padding |
| `spacing.lg` | 24 | Section gaps |
| `spacing.xl` | 32 | Section separators, large margins |
| `spacing.xxl` | 64 | Hero spacing (logo margin on intro screen) |

Screen horizontal padding: `16px` (`.container` in original).  
Footer padding: `22px` horizontal, `16px` vertical.

---

## Border Radius

Extracted from original Ionic project.

| Token | Value | Usage |
|---|---|---|
| `radius.sm` | 8 | Image containers, media cards |
| `radius.md` | 12 | File upload area, content cards |
| `radius.lg` | 32 | Buttons (primary/pill style), inputs, link bar |
| `radius.full` | 9999 | Circular buttons, tab icons, avatars, badges |

---

## Component Patterns

### Buttons

**Primary Button** — full-width, pill shape:
- Background: `colors.primary` (`#6A2EFD`) or gradient `gradientStart` → `gradientEnd`
- Text: `colors.onDark`, `bodyLarge` weight 500
- Border radius: `radius.lg` (32)
- Height: ~56px
- Padding: 16px vertical, 20px horizontal

**Dark Button** — for secondary CTAs on dark backgrounds:
- Background: `colors.backgroundDark` (`#282828`)
- Text: `colors.onDark`
- Border radius: `radius.lg` (32)
- Examples: "Share to Instagram", copy-link actions

**Ghost / Light Button**:
- Background: `colors.surface` (`#F4F4F4`)
- Text: varies
- Border radius: `radius.lg` (32)

**Circular Icon Button**:
- Size: 48×48 or 42×42
- Border radius: `radius.full`
- Background: `colors.backgroundDark` or `colors.surface`

Use shared `<Button>` component from `components/ui/Button` — do not use raw `TouchableOpacity` in screens.

### Inputs & Forms

- Background: `colors.surface` (`#F4F4F4`)
- Border: 1px solid `colors.border` (`#CACACA`)
- Border radius: `radius.lg` (32) for price input; `radius.md` (12) for standard inputs
- Focus border: 2px solid `colors.primary`
- Use `react-hook-form` for all form state
- Always show validation errors inline below the input

### Price Input

- Width: min 180px, height 60px
- Font size: 42px (`price` token), right-aligned
- Dollar sign `$` as absolute overlay on right side
- Border radius: `radius.lg`

### Cards / Post Box

- Background: `colors.surface` or `colors.background`
- Border radius: `radius.md` (12)
- Media area height: 230px, overflow hidden
- Image: `object-fit: cover`

### File Upload Area

- Height: 260px
- Background: `colors.surface`
- Border: 2px solid `colors.border`
- Border radius: `radius.md` (12)
- Box shadow: subtle elevation

### Tab Bar

- Background: `colors.tabBar` (`#282828`)
- Icon inactive: white
- Icon active background: `colors.tabIconActive` (`#5A41A0`)
- Icon size: 42×42, circular container, 8px padding

### Modals / Bottom Sheets

- Use `@gorhom/bottom-sheet` or React Native Modal
- Background: `colors.background`

### Status Badges

- Map post states to semantic colour tokens
- `active` → `colors.success`
- `expired` → `colors.muted`
- `pending` → `colors.warning`

### Separator

- Horizontal line: `colors.muted` at 1px height
- "OR" text separator: `colors.muted`, centred with lines on both sides

---

## Navigation Structure

```
Root
├── Auth Stack (unauthenticated)
│   ├── LoginScreen          (/)
│   ├── RegisterScreen       (/register)
│   └── ForgotPasswordScreen (/forgot-password)
├── App Stack — Bottom Tab (authenticated)
│   ├── CreateTab   → MainScreen     (upload content, set price, generate share card)
│   ├── PostsTab    → PostsScreen    (my posts list, 24h expiry status)
│   ├── WalletTab   → WalletScreen   (balance, payout request, transaction history)
│   └── ProfileTab  → ProfileScreen  (profile info, IBAN/SWIFT/BIC, logout, delete account)
├── Stack Screens (push)
│   └── PostDetailScreen     (/posts/:id)  (share link, countdown timer, paid views stats)
└── Public (no auth required)
    └── ViewEntryScreen      (/view/:id/:postId)  (blurred preview, Stripe payment, unlock content)
```

---

## Language

The app is **English only**. No i18n library is used.

- All user-facing strings are written directly in English in JSX
- Do **not** add an i18n library (i18next, expo-localization, etc.)
- Keep strings consistent with the original Ionic project wording
