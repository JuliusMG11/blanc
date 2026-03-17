import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { colors, spacing, typography } from '@/constants/theme';
import { getPostById, deletePost, renewPost } from '@/lib/api/posts';
import { shortenUrl } from '@/lib/utils/shortenUrl';
import { shareToWhatsApp, shareToTelegram, shareToTwitter, globalShare } from '@/lib/utils/socialShare';
import { formatPrice } from '@/lib/utils/formatPrice';
import { getTimeRemaining, isExpired } from '@/lib/utils/calculateExpiry';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

const PostDetailScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [timeLeft, setTimeLeft] = useState('');
  const [shortLink, setShortLink] = useState('');
  const [loading, setLoading] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const router = useRouter();

  const fetchPost = useCallback(async () => {
    if (!id) return;
    const data = await getPostById(id);
    setPost(data);
    if (data) {
      const link = `${process.env.EXPO_PUBLIC_APP_URL}/view/${data.id}`;
      const shortened = await shortenUrl(link);
      setShortLink(shortened);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchPost(); }, [fetchPost]);

  useEffect(() => {
    if (!post) return;
    const update = () => setTimeLeft(getTimeRemaining(post.expires_at));
    update();
    timerRef.current = setInterval(update, 60_000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [post]);

  const handleDelete = () => {
    Alert.alert('Delete post', 'Are you sure? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deletePost(id!);
          router.back();
        },
      },
    ]);
  };

  const handleRenew = async () => {
    await renewPost(id!);
    await fetchPost();
  };

  if (loading || !post) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>{loading ? 'Loading...' : 'Post not found'}</Text>
      </View>
    );
  }

  const expired = isExpired(post.expires_at);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <Badge status={expired ? 'expired' : 'active'} />
        <Text style={styles.timer}>{timeLeft}</Text>
      </View>

      <Text style={styles.title}>{post.title}</Text>
      <Text style={styles.price}>{formatPrice(post.price)}</Text>

      <View style={styles.stats}>
        <Text style={styles.stat}>{post.view_count} views</Text>
        <Text style={styles.stat}>{post.paid_view_count} paid</Text>
      </View>

      {shortLink ? (
        <View style={styles.linkRow}>
          <Text style={styles.link} numberOfLines={1}>{shortLink}</Text>
          <Button
            label="Copy"
            variant="ghost"
            onPress={() => Clipboard.setStringAsync(shortLink)}
            style={styles.copyBtn}
          />
        </View>
      ) : null}

      <View style={styles.shareSection}>
        <Button label="WhatsApp" variant="dark" onPress={() => shareToWhatsApp(shortLink)} />
        <Button label="Telegram" variant="dark" onPress={() => shareToTelegram(shortLink)} />
        <Button label="Twitter" variant="dark" onPress={() => shareToTwitter(shortLink)} />
        <Button label="Share" onPress={() => globalShare(shortLink)} />
      </View>

      {expired && (
        <Button label="Renew for 24h" onPress={handleRenew} />
      )}
      <Button label="Delete post" variant="ghost" onPress={handleDelete} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { ...typography.body, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timer: { ...typography.caption, color: colors.muted },
  title: { ...typography.heading2, color: colors.foreground },
  price: { ...typography.bodyBold, color: colors.primary },
  stats: { flexDirection: 'row', gap: spacing.lg },
  stat: { ...typography.caption, color: colors.muted },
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
  shareSection: { gap: spacing.sm },
});

export default PostDetailScreen;
