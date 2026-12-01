import { ThemedText } from "./ThemedText";
import { ThemedView } from "./ThemedView";

import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import Carousel from "react-native-reanimated-carousel";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useThemeColor } from "@/hooks/useThemeColor";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { Post } from "@/types/post";

const PostCard = ({ data }: { data: Post }) => {
  const { width } = useWindowDimensions();
  const cardWidth = width - 40;
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const likes = data._count?.likes ?? 0;
  const comments = data._count?.comments ?? 0;
  const assets = data.assets ?? [];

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

      {likes > 0 || comments > 0 ? (
        <View style={[styles.statsRow, { borderTopColor: borderColor }]}>
          <View style={styles.statItem}>
            <Ionicons name="heart-outline" size={15} color={mutedColor} />
            <ThemedText type="muted">{likes}</ThemedText>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="chatbubble-outline" size={15} color={mutedColor} />
            <ThemedText type="muted">{comments}</ThemedText>
          </View>
        </View>
      ) : null}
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
