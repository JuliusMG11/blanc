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
