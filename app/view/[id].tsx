import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { Button } from '@/components/ui/Button';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { getPostById } from '@/lib/api/posts';
import { checkPurchase } from '@/lib/api/purchases';
import { supabase } from '@/lib/supabase/client';
import { formatPrice } from '@/lib/utils/formatPrice';
import { isExpired } from '@/lib/utils/calculateExpiry';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

const ViewEntryContent = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [ageVerified, setAgeVerified] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  useEffect(() => {
    const init = async () => {
      if (!id) return;
      const [data, purchased] = await Promise.all([
        getPostById(id),
        checkPurchase(id),
      ]);
      setPost(data);
      setHasPurchased(purchased);
      setLoading(false);
    };
    init();
  }, [id]);

  const handlePayment = async () => {
    if (!post) return;
    setPaymentLoading(true);
    try {
      // Call Edge Function to create Stripe payment intent — never call Stripe API directly
      const { data, error } = await supabase.functions.invoke('create-payment-intent', {
        body: { postId: post.id, amount: Math.round(post.price * 100) },
      });
      if (error) throw new Error(error.message);

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'Blanc',
        paymentIntentClientSecret: data.clientSecret,
      });
      if (initError) throw new Error(initError.message);

      const { error: presentError } = await presentPaymentSheet();
      if (presentError) {
        if (presentError.code !== 'Canceled') throw new Error(presentError.message);
        return;
      }

      setHasPurchased(true);
    } catch (e: unknown) {
      Alert.alert('Payment failed', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Loading...</Text>
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Content not found</Text>
      </View>
    );
  }

  if (isExpired(post.expires_at)) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>This content has expired</Text>
      </View>
    );
  }

  // 18+ age gate
  if (post.is_adult && !ageVerified) {
    return (
      <Modal visible transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.ageCard}>
            <Text style={styles.ageTitle}>18+ Content</Text>
            <Text style={styles.ageBody}>
              This content is intended for adults only. You must be 18 or older to view it.
            </Text>
            <Button label="I am 18 or older" onPress={() => setAgeVerified(true)} />
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.previewWrapper}>
        <Image
          source={{ uri: post.preview_url }}
          style={styles.preview}
          blurRadius={hasPurchased ? 0 : 40}
          resizeMode="cover"
          accessibilityLabel={hasPurchased ? post.title : 'Blurred preview — pay to unlock'}
        />
        {!hasPurchased && (
          <View style={styles.previewOverlay}>
            <Text style={styles.previewHint}>Pay to unlock</Text>
          </View>
        )}
      </View>

      <Text style={styles.title}>{post.title}</Text>

      {hasPurchased ? (
        <View style={styles.unlockedSection}>
          <Text style={styles.unlocked}>Content unlocked!</Text>
        </View>
      ) : (
        <View style={styles.paySection}>
          <Text style={styles.price}>{formatPrice(post.price)}</Text>
          <Button
            label={`Unlock for ${formatPrice(post.price)}`}
            onPress={handlePayment}
            loading={paymentLoading}
          />
        </View>
      )}
    </ScrollView>
  );
};

const ViewEntryScreen = () => (
  <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY!}>
    <ViewEntryContent />
  </StripeProvider>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { gap: spacing.md },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  empty: { ...typography.body, color: colors.muted, textAlign: 'center' },
  previewWrapper: { height: 400, overflow: 'hidden', position: 'relative' },
  preview: { width: '100%', height: '100%' },
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  previewHint: { ...typography.bodyBold, color: colors.onDark },
  title: {
    ...typography.heading2,
    color: colors.foreground,
    paddingHorizontal: spacing.md,
  },
  paySection: {
    padding: spacing.md,
    gap: spacing.md,
    alignItems: 'center',
  },
  price: { ...typography.price, color: colors.primary },
  unlockedSection: {
    padding: spacing.md,
    alignItems: 'center',
  },
  unlocked: { ...typography.bodyBold, color: colors.success },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  ageCard: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
    width: '100%',
  },
  ageTitle: {
    ...typography.heading2,
    color: colors.foreground,
    textAlign: 'center',
  },
  ageBody: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
  },
});

export default ViewEntryScreen;
