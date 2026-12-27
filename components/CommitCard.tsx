import { useEffect, useRef, useState } from "react";
import { ThemedText } from "./ThemedText";
import { ThemedView } from "./ThemedView";

import { Image, Linking, Pressable, StyleSheet, View } from "react-native";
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
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { confirmAsync, showAlert } from "@/lib/dialogs";
import { fileLabelForUrl, isImageUrl } from "@/lib/media";
import { useIsBlocked } from "@/lib/moderation";
import { ModerationMenuButton } from "./ModerationMenu";
import type { Commit } from "@/types/commit";

type ExplainResult =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "loaded"; text: string }
  | { status: "error"; message: string };

type Props = {
  data: Commit;
  /** Lets the parent list drop the commit; without it the card just hides itself. */
  onDeleted?: (commitId: string) => void;
};

const CommitCard = ({ data, onDeleted }: Props) => {
  const router = useRouter();
  const { user } = useAuth();
  const authorId = data.Author?.id ?? data.authorId;
  const isOwn = !!user && authorId === user.id;
  const authorBlocked = useIsBlocked(authorId);
  const [deleted, setDeleted] = useState(false);
  // Measured rather than derived from the window: the card's inner width
  // depends on its own margins/padding and on any max-width its list applies.
  const [mediaWidth, setMediaWidth] = useState(0);
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const dangerColor = useThemeColor({}, "danger");
  const comments = data._count?.comments ?? 0;
  const assets = data.assets ?? [];
  const images = assets.filter(isImageUrl);
  const files = assets.filter((url) => !isImageUrl(url));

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

  // Same FlatList-reuse concern as the like state above: a different commit
  // can land in this instance, so a stale explanation must not carry over.
  useEffect(() => {
    setDeleted(false);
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
      const result = await apiFetch<{ explanation: string }>(`/commit/${data.id}/explain`, {
        method: "POST",
      });
      setExplainResult({ status: "loaded", text: result.explanation });
    } catch (e) {
      setExplainResult({ status: "error", message: getErrorMessage(e, "Couldn't explain this one.") });
    }
  };

  const deleteCommit = async () => {
    const ok = await confirmAsync({
      title: "Delete this commit?",
      message: "It will be removed for everyone. This can't be undone.",
      confirmText: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await apiFetch("/commit/delete", { method: "DELETE", body: { id: data.id } });
      setDeleted(true);
      onDeleted?.(data.id);
    } catch (e) {
      showAlert("Couldn't delete commit", getErrorMessage(e, "Try again in a moment."));
    }
  };

  const toggleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => c + (nextLiked ? 1 : -1));
    heartScale.value = withSequence(withSpring(1.3, { damping: 8 }), withSpring(1));
    try {
      await apiFetch(`/commit/${data.id}/like`, { method: nextLiked ? "POST" : "DELETE" });
    } catch {
      // revert the optimistic update on failure
      setLiked(!nextLiked);
      setLikeCount((c) => c + (nextLiked ? -1 : 1));
    }
  };

  if (deleted || authorBlocked) return null;

  return (
    <ThemedView
      variant="surface"
      style={styles.card}
      onLayout={(e) => setMediaWidth(e.nativeEvent.layout.width - styles.card.padding * 2)}
    >
      <View style={styles.metaRow}>
        <Pressable
          style={styles.identityRow}
          disabled={!data.Author?.username}
          onPress={() => router.push(`/profile/${data.Author!.username}`)}
          accessibilityRole="link"
          accessibilityLabel={data.Author?.username ? `View @${data.Author.username}'s profile` : undefined}
        >
          <Avatar size={24} uri={data.Author?.avatarUrl} />
          <ThemedText type="mono" numberOfLines={1} style={[styles.username, { color: mutedColor }]}>
            @{data.Author?.username ?? "unknown"}
          </ThemedText>
          {data.Author ? <VerificationBadge tier={data.Author.verificationTier} /> : null}
          {data.createdAt ? (
            <ThemedText type="muted" style={styles.timestamp}>
              · {formatRelativeTime(data.createdAt)}
            </ThemedText>
          ) : null}
        </Pressable>
        <View style={styles.metaTrailing}>
          {data.language ? (
            <View style={[styles.languageTag, styles.languagePill, { borderColor }]}>
              <ThemedText type="mono" numberOfLines={1} style={styles.languageTagText}>
                {data.language}
              </ThemedText>
            </View>
          ) : null}
          {user && !isOwn && authorId ? (
            <ModerationMenuButton
              target={{
                type: "COMMIT",
                id: data.id,
                owner: { id: authorId, username: data.Author?.username ?? null },
              }}
              size={18}
            />
          ) : null}
        </View>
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
            <View key={tag} style={[styles.languageTag, styles.hashtag, { borderColor }]}>
              <ThemedText type="mono" numberOfLines={1} style={styles.languageTagText}>
                #{tag}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}

      {images.length > 0 && mediaWidth > 0 ? (
        <Carousel
          key={data.id}
          width={mediaWidth}
          height={mediaWidth / 2}
          data={images}
          loop={images.length > 1}
          enabled={images.length > 1}
          renderItem={({ item }) => (
            <View style={styles.assetWrapper}>
              <Image source={{ uri: item }} style={{ width: mediaWidth, height: mediaWidth / 2 }} />
            </View>
          )}
        />
      ) : null}

      {files.map((url) => (
        <Pressable
          key={url}
          onPress={() => Linking.openURL(url)}
          accessibilityRole="link"
          style={[styles.fileRow, { borderColor }]}
        >
          <Ionicons name="document-attach-outline" size={16} color={mutedColor} />
          <ThemedText type="muted" style={styles.fileLabel}>
            {fileLabelForUrl(url)}
          </ThemedText>
          <Ionicons name="open-outline" size={14} color={mutedColor} />
        </Pressable>
      ))}

      {data.content && data.language ? (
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
          hitSlop={12}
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
        <View style={styles.statItem} accessibilityLabel={`${comments} comments`}>
          <Ionicons name="chatbubble-outline" size={15} color={mutedColor} />
          <ThemedText type="muted">{comments}</ThemedText>
        </View>
        {isOwn ? (
          <Pressable
            onPress={deleteCommit}
            hitSlop={12}
            style={styles.deleteButton}
            accessibilityRole="button"
            accessibilityLabel="Delete commit"
          >
            <Ionicons name="trash-outline" size={15} color={mutedColor} />
          </Pressable>
        ) : null}
      </View>
    </ThemedView>
  );
};

export default CommitCard;

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    gap: 10,
  },
  // Shrink priority when the row is crowded: the username truncates first,
  // then the language pill (capped); the badge, time and ••• never shrink,
  // so the report/block menu can't be pushed off the card.
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  metaTrailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 0,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  username: {
    flexShrink: 1,
  },
  timestamp: {
    fontSize: 13,
    flexShrink: 0,
  },
  // Fits "TypeScript" / "Objective-C"; longer labels ellipsize so the
  // author keeps the room.
  languagePill: {
    maxWidth: 96,
  },
  hashtag: {
    maxWidth: "100%",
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
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fileLabel: {
    flex: 1,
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
  deleteButton: {
    marginLeft: "auto",
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
