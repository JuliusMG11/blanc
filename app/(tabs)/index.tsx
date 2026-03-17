import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { supabase } from '@/lib/supabase/client';
import { createPost } from '@/lib/api/posts';
import { shortenUrl } from '@/lib/utils/shortenUrl';
import { shareToWhatsApp, shareToTelegram, shareToTwitter, globalShare } from '@/lib/utils/socialShare';

type Step = 'upload' | 'share';
type FormData = { title: string; price: string };

const MainScreen = () => {
  const [step, setStep] = useState<Step>('upload');
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [shortLink, setShortLink] = useState('');

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>();

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 1,
    });
    if (!result.canceled && result.assets[0]) {
      let uri = result.assets[0].uri;
      const mime = result.assets[0].mimeType ?? 'image/jpeg';
      if (mime.startsWith('image/')) {
        const compressed = await ImageManipulator.manipulateAsync(
          uri,
          [],
          { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
        );
        uri = compressed.uri;
      }
      setFileUri(uri);
      setMimeType(mime);
    }
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain',
      ],
    });
    if (!result.canceled && result.assets[0]) {
      setFileUri(result.assets[0].uri);
      setMimeType(result.assets[0].mimeType ?? 'application/octet-stream');
    }
  };

  const uploadFile = async (uri: string, bucket: string, path: string): Promise<string> => {
    const response = await fetch(uri);
    const blob = await response.blob();
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob);
    });
    const { error } = await supabase.storage.from(bucket).upload(path, arrayBuffer, {
      contentType: mimeType,
    });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  };

  const onSubmit = async (data: FormData) => {
    if (!fileUri) {
      Alert.alert('Please select a file');
      return;
    }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const timestamp = Date.now();
      const ext = mimeType.split('/')[1] ?? 'bin';
      const filePath = `${user.id}/${timestamp}.${ext}`;
      const previewPath = `${user.id}/${timestamp}_preview.jpg`;

      const fileUrl = await uploadFile(fileUri, 'posts', filePath);

      const previewUrl = mimeType.startsWith('image/')
        ? await uploadFile(fileUri, 'previews', previewPath)
        : `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/previews/placeholder.jpg`;

      // Share card is generated async via Edge Function — use preview as placeholder
      const shareCardUrl = previewUrl;

      const post = await createPost({
        title: data.title,
        price: parseFloat(data.price),
        is_adult: false,
        file_url: fileUrl,
        preview_url: previewUrl,
        share_card_url: shareCardUrl,
      });

      const link = `${process.env.EXPO_PUBLIC_APP_URL}/view/${post.id}`;
      const shortened = await shortenUrl(link);
      setShortLink(shortened);
      setStep('share');
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const resetFlow = () => {
    setStep('upload');
    setFileUri(null);
    setShortLink('');
  };

  if (step === 'share') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Your link is ready!</Text>

        <View style={styles.linkRow}>
          <Text style={styles.link} numberOfLines={1}>{shortLink}</Text>
          <Button
            label="Copy"
            variant="ghost"
            onPress={() => Clipboard.setStringAsync(shortLink)}
            style={styles.copyBtn}
          />
        </View>

        <Button label="WhatsApp" variant="dark" onPress={() => shareToWhatsApp(shortLink)} />
        <Button label="Telegram" variant="dark" onPress={() => shareToTelegram(shortLink)} />
        <Button label="Twitter" variant="dark" onPress={() => shareToTwitter(shortLink)} />
        <Button label="Share" onPress={() => globalShare(shortLink)} />
        <Button label="Create another" variant="ghost" onPress={resetFlow} />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Create post</Text>

        <TouchableOpacity
          style={styles.uploadArea}
          onPress={pickImage}
          accessibilityRole="button"
          accessibilityLabel="Select image or video"
        >
          {fileUri ? (
            <Text style={styles.uploadedText}>File selected ✓</Text>
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={48} color={colors.muted} />
              <Text style={styles.uploadText}>Tap to select image or video</Text>
            </>
          )}
        </TouchableOpacity>

        <Button label="Or pick a document" variant="ghost" onPress={pickDocument} />

        <Controller
          control={control}
          name="title"
          rules={{ required: 'Title is required' }}
          render={({ field: { onChange, value } }) => (
            <Input
              label="Title"
              placeholder="What's inside?"
              value={value}
              onChangeText={onChange}
              error={errors.title?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="price"
          rules={{
            required: 'Price is required',
            validate: (v) => parseFloat(v) > 0 || 'Price must be greater than 0',
          }}
          render={({ field: { onChange, value } }) => (
            <Input
              label="Price (USD)"
              placeholder="9.99"
              value={value}
              onChangeText={onChange}
              keyboardType="decimal-pad"
              error={errors.price?.message}
            />
          )}
        />

        <Button label="Publish" onPress={handleSubmit(onSubmit)} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  heading: { ...typography.heading2, color: colors.foreground },
  uploadArea: {
    height: 260,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  uploadText: { ...typography.body, color: colors.muted },
  uploadedText: { ...typography.bodyBold, color: colors.success },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.sm,
  },
  link: { flex: 1, ...typography.caption, color: colors.foreground },
  copyBtn: { width: 'auto', height: 36, paddingHorizontal: spacing.md },
});

export default MainScreen;
