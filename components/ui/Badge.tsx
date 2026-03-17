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
