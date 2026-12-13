import { useEffect, useRef, useState } from "react";
import { ThemedText } from "./ThemedText";
import { ThemedView } from "./ThemedView";

import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Carousel from "react-native-reanimated-carousel";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "./Avatar";
import { VerificationBadge } from "./VerificationBadge";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Post } from "@/types/post";

type ExplainResult =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "loaded"; text: string }
  | { status: "error"; message: string };

const PostCard = ({ data }: { data: Post }) => {
  const router = useRouter();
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

  const [explainOpen, setExplainOpen] = useState(false);
  const [explainResult, setExplainResult] = useState<ExplainResult>({ status: "idle" });
  // A ref (not state) because it must block a second concurrent fetch
  // synchronously -- two onPress calls from a rapid double-tap both read
  // the same stale `explainResult` from their render closure, so a state
  // check alone can't stop the second one from firing before the first
  // call's setState has a chance to land.
  const explainRequestedRef = useRef(false);

  // Same FlatList-reuse concern as the like state above: a different post
  // can land in this instance, so a stale explanation must not carry over.
  useEffect(() => {
    setExplainOpen(false);
    setExplainResult({ status: "idle" });
    explainRequestedRef.current = false;
  }, [data.id]);

  const heartScale = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const toggleExplain = async () => {
    if (explainOpen) {
      setExplainOpen(false);
      return;
    }
    setExplainOpen(true);
    if (explainRequestedRef.current) return;
    explainRequestedRef.current = true;
    setExplainResult({ status: "loading" });
    try {
      const result = await apiFetch<{ explanation: string }>(`/post/${data.id}/explain`, {
        method: "POST",
      });
      setExplainResult({ status: "loaded", text: result.explanation });
    } catch (e) {
      setExplainResult({ status: "error", message: getErrorMessage(e, "Couldn't explain this one.") });
    }
  };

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
        <Pressable
          style={styles.identityRow}
          disabled={!data.Author?.username}
          onPress={() => router.push(`/profile/${data.Author!.username}`)}
        >
          <Avatar size={24} uri={data.Author?.avatarUrl} />
          <ThemedText type="mono" style={{ color: mutedColor }}>
            @{data.Author?.username ?? "unknown"}
          </ThemedText>
          {data.Author ? <VerificationBadge tier={data.Author.verificationTier} /> : null}
          {data.createdAt ? (
            <ThemedText type="muted" style={styles.timestamp}>
              · {formatRelativeTime(data.createdAt)}
            </ThemedText>
          ) : null}
        </Pressable>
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

      {data.aiSummary ? (
        <View style={styles.aiSummaryRow}>
          <Ionicons name="sparkles-outline" size={13} color={mutedColor} />
          <ThemedText type="muted" style={styles.aiSummary} numberOfLines={2}>
            {data.aiSummary}
          </ThemedText>
        </View>
      ) : null}

      {data.aiTags && data.aiTags.length > 0 ? (
        <View style={styles.tagsRow}>
          {data.aiTags.map((tag) => (
            <View key={tag} style={[styles.languageTag, { borderColor }]}>
              <ThemedText type="mono" style={styles.languageTagText}>
                #{tag}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}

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

      {data.content ? (
        <Pressable onPress={toggleExplain} hitSlop={8}>
          <ThemedText type="link" style={styles.explainToggle}>
            {explainOpen ? "Hide explanation" : "Explain this code"}
          </ThemedText>
        </Pressable>
      ) : null}

      {explainOpen ? (
        <View style={[styles.explainPanel, { borderColor }]}>
          {explainResult.status === "loading" ? (
            <ThemedText type="muted">Thinking…</ThemedText>
          ) : explainResult.status === "error" ? (
            <ThemedText type="muted" style={{ color: dangerColor }}>
              {explainResult.message}
            </ThemedText>
          ) : explainResult.status === "loaded" ? (
            <ThemedText type="muted">{explainResult.text}</ThemedText>
          ) : null}
        </View>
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
    alignItems: "center",
    gap: 6,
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
  aiSummaryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  aiSummary: {
    flex: 1,
    fontStyle: "italic",
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  explainToggle: {
    fontSize: 13,
  },
  explainPanel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: 12,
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
