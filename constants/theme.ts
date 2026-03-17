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

// Backward compat for existing Expo template files
export const Colors = {
  light: {
    text: colors.foreground,
    background: colors.background,
    tint: colors.primary,
    icon: colors.muted,
    tabIconDefault: colors.muted,
    tabIconSelected: colors.primary,
  },
  dark: {
    text: colors.onDark,
    background: colors.backgroundDark,
    tint: colors.primary,
    icon: colors.muted,
    tabIconDefault: colors.muted,
    tabIconSelected: colors.primary,
  },
};
