import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { formatPrice } from '@/lib/utils/formatPrice';
import { formatDate } from '@/lib/utils/formatDate';
import { getTimeRemaining, isExpired } from '@/lib/utils/calculateExpiry';
import type { Database } from '@/lib/types/database.types';

type Post = Database['public']['Tables']['posts']['Row'];

interface PostBoxProps {
  post: Post;
  onPress: () => void;
}

export const PostBox = ({ post, onPress }: PostBoxProps) => {
  const expired = isExpired(post.expires_at);
  const timeLeft = getTimeRemaining(post.expires_at);

  return (
    <TouchableOpacity
      style={[styles.card, expired && styles.cardExpired]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Post: ${post.title}`}
    >
      <View style={styles.media}>
        <Image
          source={{ uri: post.preview_url }}
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel={post.title}
        />
        {expired && (
          <View style={styles.expiredOverlay}>
            <Text style={styles.expiredText}>Expired</Text>
          </View>
        )}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{post.title}</Text>
        <Text style={styles.price}>{formatPrice(post.price)}</Text>
        <View style={styles.meta}>
          <Text style={styles.metaText}>{post.paid_view_count} paid views</Text>
          <Text style={styles.metaText}>{expired ? formatDate(post.created_at) : timeLeft}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden' },
  cardExpired: { opacity: 0.6 },
  media: { height: 230, backgroundColor: colors.border },
  image: { width: '100%', height: '100%' },
  expiredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiredText: { ...typography.bodyBold, color: colors.onDark },
  info: { padding: spacing.md, gap: spacing.xs },
  title: { ...typography.heading3, color: colors.foreground },
  price: { ...typography.bodyBold, color: colors.primary },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  metaText: { ...typography.caption, color: colors.muted },
});
