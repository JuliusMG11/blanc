import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { Link } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, spacing, typography } from '@/constants/theme';
import { register } from '@/lib/api/auth';

type FormData = {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

const RegisterScreen = () => {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit, watch, formState: { errors } } = useForm<FormData>();
  const password = watch('password');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await register(data.email, data.password, data.displayName);
      // Auth state listener in _layout.tsx handles navigation
    } catch (e: unknown) {
      Alert.alert('Registration failed', e instanceof Error ? e.message : 'Please try again');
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
        <Text style={styles.logo}>BLANC</Text>
        <Text style={styles.heading}>Create account</Text>

        <View style={styles.form}>
          <Controller
            control={control}
            name="displayName"
            rules={{
              required: 'Display name is required',
              minLength: { value: 2, message: 'Min 2 characters' },
            }}
            render={({ field: { onChange, value } }) => (
              <Input
                label="Display name"
                placeholder="Your name"
                value={value}
                onChangeText={onChange}
                error={errors.displayName?.message}
              />
            )}
          />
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
          <Controller
            control={control}
            name="password"
            rules={{
              required: 'Password is required',
              minLength: { value: 8, message: 'Min 8 characters' },
            }}
            render={({ field: { onChange, value } }) => (
              <Input
                label="Password"
                placeholder="••••••••"
                value={value}
                onChangeText={onChange}
                secureTextEntry
                error={errors.password?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="confirmPassword"
            rules={{
              required: 'Please confirm your password',
              validate: (v) => v === password || 'Passwords do not match',
            }}
            render={({ field: { onChange, value } }) => (
              <Input
                label="Confirm password"
                placeholder="••••••••"
                value={value}
                onChangeText={onChange}
                secureTextEntry
                error={errors.confirmPassword?.message}
              />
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
  scroll: {
    flexGrow: 1,
    padding: spacing.md,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  logo: {
    ...typography.heading1,
    color: colors.primary,
    textAlign: 'center',
  },
  heading: {
    ...typography.heading2,
    color: colors.foreground,
    textAlign: 'center',
  },
  form: { gap: spacing.md },
});

export default RegisterScreen;
