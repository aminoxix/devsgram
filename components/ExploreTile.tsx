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
// the reels row in query results render reels identically. Tapping a post
// opens the standalone post view; tapping a reel opens the standalone reel
// view.
//
// Most posts here are code/text, not photos (this is a dev-focused feed,
// not a photo one) -- a literal Instagram-style grid tile with no image
// just reads as a broken/missing thumbnail. So a thumbnail-less post
// renders as a small text card (title + language) instead of a blank box;
// reels, which always have a real thumbnail, keep the photo-tile treatment.
export function ExploreTile({ item, size }: Props) {
  const router = useRouter();
  const surfaceColor = useThemeColor({}, "surface");
  const borderColor = useThemeColor({}, "border");
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");

  const thumbnailUrl = item.kind === "reel" ? item.thumbnailUrl : item.assets.find(isImageUrl);

  return (
    <Pressable
      onPress={() => (item.kind === "post" ? router.push(`/post/${item.id}`) : router.push(`/reel/${item.id}`))}
      accessibilityRole="link"
      accessibilityLabel={item.kind === "post" ? `Post: ${item.title}` : "Reel"}
      style={[
        styles.tile,
        { width: size, height: size, backgroundColor: thumbnailUrl ? borderColor : surfaceColor, borderColor },
        !thumbnailUrl && styles.textTile,
      ]}
    >
      {thumbnailUrl ? (
        <Image source={{ uri: thumbnailUrl }} style={styles.image} />
      ) : item.kind === "post" ? (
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
      {item.kind === "reel" ? (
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
