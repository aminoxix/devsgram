import { useEffect, useState } from "react";
import { ThemedText } from "./ThemedText";
import { ThemedView } from "./ThemedView";

import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Carousel from "react-native-reanimated-carousel";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useThemeColor } from "@/hooks/useThemeColor";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { apiFetch } from "@/lib/api";
import type { Post } from "@/types/post";

const PostCard = ({ data }: { data: Post }) => {
  const { width } = useWindowDimensions();
  const cardWidth = width - 40;
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const dangerColor = useThemeColor({}, "danger");
  const comments = data._count?.comments ?? 0;
  const assets = data.assets ?? [];

  const [liked, setLiked] = useState(data.likedByMe ?? false);
  const [likeCount, setLikeCount] = useState(data._count?.likes ?? 0);

  // FlatList reuses this component instance across refetches (same
  // keyExtractor), so a refreshed `data` prop needs to resync local state --
  // otherwise a like from another session stays invisible until remount.
  useEffect(() => {
    setLiked(data.likedByMe ?? false);
    setLikeCount(data._count?.likes ?? 0);
  }, [data.id, data.likedByMe, data._count?.likes]);

  const heartScale = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const toggleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => c + (nextLiked ? 1 : -1));
    heartScale.value = withSequence(withSpring(1.3, { damping: 8 }), withSpring(1));
    try {
      await apiFetch(`/post/${data.id}/like`, { method: nextLiked ? "POST" : "DELETE" });
    } catch {
      // revert the optimistic update on failure
      setLiked(!nextLiked);
      setLikeCount((c) => c + (nextLiked ? -1 : 1));
    }
  };

  return (
    <ThemedView variant="surface" style={styles.card}>
      <View style={styles.metaRow}>
        <View style={styles.identityRow}>
          <ThemedText type="mono" style={{ color: mutedColor }}>
            @{data.Author?.username ?? "unknown"}
          </ThemedText>
          {data.createdAt ? (
            <ThemedText type="muted" style={styles.timestamp}>
              · {formatRelativeTime(data.createdAt)}
            </ThemedText>
          ) : null}
        </View>
        {data.language ? (
          <View style={[styles.languageTag, { borderColor }]}>
            <ThemedText type="mono" style={styles.languageTagText}>
              {data.language}
            </ThemedText>
          </View>
        ) : null}
      </View>

      {data.title && <ThemedText type="defaultSemiBold">{data.title}</ThemedText>}
      {data.content && (
        <ThemedText type="mono" numberOfLines={6} style={styles.content}>
          {data.content}
        </ThemedText>
      )}

      {assets.length ? (
        <Carousel
          loop
          key={data.id}
          width={cardWidth}
          autoPlay={true}
          mode="parallax"
          height={cardWidth / 2}
          data={assets}
          scrollAnimationDuration={1000}
          renderItem={({ index }) => (
            <View style={styles.assetWrapper}>
              <Image
                source={{ uri: assets[index] }}
                style={{ width: cardWidth, height: cardWidth / 2 }}
              />
            </View>
          )}
        />
      ) : null}

      <View style={[styles.statsRow, { borderTopColor: borderColor }]}>
        <Pressable
          onPress={toggleLike}
          hitSlop={8}
          style={styles.statItem}
          accessibilityRole="button"
          accessibilityLabel={liked ? "Unlike" : "Like"}
        >
          <Animated.View style={heartStyle}>
            <Ionicons
              name={liked ? "heart" : "heart-outline"}
              size={16}
              color={liked ? dangerColor : mutedColor}
            />
          </Animated.View>
          <ThemedText type="muted" style={liked ? { color: dangerColor } : undefined}>
            {likeCount}
          </ThemedText>
        </Pressable>
        <View style={styles.statItem}>
          <Ionicons name="chatbubble-outline" size={15} color={mutedColor} />
          <ThemedText type="muted">{comments}</ThemedText>
        </View>
      </View>
    </ThemedView>
  );
};

export default PostCard;

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    gap: 10,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  timestamp: {
    fontSize: 13,
  },
  languageTag: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  languageTagText: {
    fontSize: 11,
  },
  content: {
    opacity: 0.85,
  },
  assetWrapper: {
    borderRadius: 10,
    overflow: "hidden",
  },
  statsRow: {
    flexDirection: "row",
    gap: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
