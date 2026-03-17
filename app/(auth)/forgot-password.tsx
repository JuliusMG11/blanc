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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Reset password</Text>

        {sent ? (
          <View style={styles.form}>
            <Text style={styles.body}>
              Check your inbox — a reset link has been sent.
            </Text>
            <Button label="Back to Sign In" onPress={() => router.replace('/(auth)')} />
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.body}>
              Enter your email and we'll send you a reset link.
            </Text>
            <Controller
              control={control}
              name="email"
              rules={{
                required: 'Email is required',
                pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' },
              }}
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Email"
                  placeholder="your@email.com"
                  value={value}
                  onChangeText={onChange}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={errors.email?.message}
                />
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
  scroll: {
    flexGrow: 1,
    padding: spacing.md,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  heading: { ...typography.heading2, color: colors.foreground },
  body: { ...typography.body, color: colors.muted },
  form: { gap: spacing.md },
});

export default ForgotPasswordScreen;
