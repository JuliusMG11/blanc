import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { BankInfoModal } from '@/components/modals/BankInfoModal';
import { colors, spacing, typography } from '@/constants/theme';
import { getProfile } from '@/lib/api/profiles';
import { logout } from '@/lib/api/auth';
import { deleteAccount } from '@/lib/api/profiles';
import type { Database } from '@/lib/types/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

const ProfileScreen = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [bankModalVisible, setBankModalVisible] = useState(false);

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
    Alert.alert(
      'Delete account',
      'This will permanently delete your account and all data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
            } catch (e: unknown) {
              Alert.alert('Error', e instanceof Error ? e.message : 'Please try again');
            }
          },
        },
      ]
    );
  };

  return (
    <>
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
          <Text style={styles.label}>SWIFT / BIC</Text>
          <Text style={styles.value}>
            {profile?.swift ? `${profile.swift} / ${profile.bic}` : 'Not set'}
          </Text>
        </View>

        <Button
          label="Edit bank details"
          variant="ghost"
          onPress={() => setBankModalVisible(true)}
        />

        <View style={styles.divider} />

        <Button label="Sign out" variant="ghost" onPress={handleLogout} />
        <Button label="Delete account" variant="ghost" onPress={handleDeleteAccount} />
      </ScrollView>

      <BankInfoModal
        visible={bankModalVisible}
        initialValues={{
          iban: profile?.iban ?? '',
          swift: profile?.swift ?? '',
          bic: profile?.bic ?? '',
        }}
        onClose={() => setBankModalVisible(false)}
        onSaved={fetchProfile}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  heading: { ...typography.heading2, color: colors.foreground },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.xs,
  },
  label: { ...typography.micro, color: colors.muted },
  value: { ...typography.body, color: colors.foreground },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
});

export default ProfileScreen;
