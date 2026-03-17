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
