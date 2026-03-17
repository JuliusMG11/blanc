import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, spacing, typography } from '@/constants/theme';
import { useForm, Controller } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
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
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    defaultValues: initialValues,
  });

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
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Bank account</Text>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Text style={styles.closeText}>Done</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Controller
            control={control}
            name="iban"
            rules={{ required: 'IBAN is required' }}
            render={({ field: { onChange, value } }) => (
              <Input
                label="IBAN"
                placeholder="DE89 3704 0044 0532 0130 00"
                value={value}
                onChangeText={onChange}
                autoCapitalize="characters"
                error={errors.iban?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="swift"
            rules={{ required: 'SWIFT/BIC is required' }}
            render={({ field: { onChange, value } }) => (
              <Input
                label="SWIFT / BIC"
                placeholder="COBADEFFXXX"
                value={value}
                onChangeText={onChange}
                autoCapitalize="characters"
                error={errors.swift?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="bic"
            rules={{ required: 'BIC is required' }}
            render={({ field: { onChange, value } }) => (
              <Input
                label="BIC"
                placeholder="COBADEFFXXX"
                value={value}
                onChangeText={onChange}
                autoCapitalize="characters"
                error={errors.bic?.message}
              />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { ...typography.heading3, color: colors.foreground },
  closeText: { ...typography.bodyBold, color: colors.primary },
  content: { padding: spacing.md, gap: spacing.md },
});
