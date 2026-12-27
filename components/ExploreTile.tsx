import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { isImageUrl } from "@/lib/media";
import type { ExploreItem } from "@/types/explore";

type Props = {
  item: ExploreItem;
  size: number;
};

// A single Explore/search-results tile -- shared so the no-query grid and
// the loops row in query results render loops identically. Tapping a commit
// opens the standalone commit view; tapping a loop opens the standalone loop
// view.
//
// Most commits here are code/text, not photos (this is a dev-focused feed,
// not a photo one) -- a literal Instagram-style grid tile with no image
// just reads as a broken/missing thumbnail. So a thumbnail-less commit
// renders as a small text card (title + language) instead of a blank box;
// loops, which always have a real thumbnail, keep the photo-tile treatment.
export function ExploreTile({ item, size }: Props) {
  const router = useRouter();
  const surfaceColor = useThemeColor({}, "surface");
  const borderColor = useThemeColor({}, "border");
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");

  const thumbnailUrl = item.kind === "loop" ? item.thumbnailUrl : item.assets.find(isImageUrl);

  return (
    <Pressable
      onPress={() => (item.kind === "commit" ? router.push(`/commit/${item.id}`) : router.push(`/loop/${item.id}`))}
      accessibilityRole="link"
      accessibilityLabel={item.kind === "commit" ? `Commit: ${item.title}` : "Loop"}
      style={[
        styles.tile,
        { width: size, height: size, backgroundColor: thumbnailUrl ? borderColor : surfaceColor, borderColor },
        !thumbnailUrl && styles.textTile,
      ]}
    >
      {thumbnailUrl ? (
        <Image source={{ uri: thumbnailUrl }} style={styles.image} />
      ) : item.kind === "commit" ? (
        <>
          <ThemedText style={[styles.textTileTitle, { color: textColor }]} numberOfLines={4}>
            {item.title}
          </ThemedText>
          {item.language ? (
            <ThemedText type="muted" style={styles.textTileLanguage} numberOfLines={1}>
              {item.language}
            </ThemedText>
          ) : null}
        </>
      ) : (
        <Ionicons name="film-outline" size={28} color={mutedColor} />
      )}
      {item.kind === "loop" ? (
        <View style={styles.playBadge}>
          <Ionicons name="play" size={14} color="#fff" />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  textTile: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 10,
  },
  textTileTitle: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "600",
  },
  textTileLanguage: {
    fontSize: 11,
    lineHeight: 14,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  playBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
});
