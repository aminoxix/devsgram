import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } from "react-native-google-mobile-ads";

import { Fonts } from "@/constants/Typography";
import { useThemeColors } from "@/hooks/useThemeColors";
import type { LoadedAd } from "@/lib/ads/types";

// The three ad layouts, each built to sit among the content it's mixed into:
// a feed ad looks like a commit card, a Discover ad like a grid tile, a story
// ad like a story. Each is clearly labelled "Sponsored", and the network's
// own "AdChoices" icon is drawn by NativeAdView itself.
//
// Text the SDK has to register for click tracking (headline, body, button
// label, icon) is wrapped in NativeAsset, whose child has to be a plain
// React Native view, not one of our themed wrappers.

function SponsoredLabel({ color }: { color: string }) {
  return <Text style={[styles.sponsored, { color }]}>Sponsored</Text>;
}

export function FeedAdCard({ ad }: { ad: LoadedAd }) {
  const colors = useThemeColors();
  const name = ad.advertiser || ad.headline;
  const aspectRatio = ad.mediaContent?.aspectRatio || 16 / 9;

  return (
    <NativeAdView
      nativeAd={ad}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.cardHeader}>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={[styles.icon, { backgroundColor: colors.border }]} />
          </NativeAsset>
        ) : null}
        <View style={styles.cardIdentity}>
          <NativeAsset assetType={ad.advertiser ? NativeAssetType.ADVERTISER : NativeAssetType.HEADLINE}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {name}
            </Text>
          </NativeAsset>
          <SponsoredLabel color={colors.textMuted} />
        </View>
      </View>

      {ad.advertiser ? (
        <NativeAsset assetType={NativeAssetType.HEADLINE}>
          <Text style={[styles.headline, { color: colors.text }]} numberOfLines={2}>
            {ad.headline}
          </Text>
        </NativeAsset>
      ) : null}

      {ad.body ? (
        <NativeAsset assetType={NativeAssetType.BODY}>
          <Text style={[styles.body, { color: colors.textMuted }]} numberOfLines={3}>
            {ad.body}
          </Text>
        </NativeAsset>
      ) : null}

      <NativeMediaView style={[styles.cardMedia, { aspectRatio, backgroundColor: colors.border }]} resizeMode="cover" />

      {ad.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <Text style={[styles.cardCta, { color: colors.text, borderColor: colors.border }]}>{ad.callToAction}</Text>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

export function DiscoverAdTile({ ad, size }: { ad: LoadedAd; size: number }) {
  const colors = useThemeColors();
  return (
    <NativeAdView nativeAd={ad} style={[styles.tile, { width: size, height: size, backgroundColor: colors.border }]}>
      <NativeMediaView style={StyleSheet.absoluteFill} resizeMode="cover" />
      <View style={styles.tileBadge} pointerEvents="none">
        <Text style={styles.tileBadgeText}>Sponsored</Text>
      </View>
      <View style={styles.tileCaption} pointerEvents="box-none">
        <NativeAsset assetType={NativeAssetType.HEADLINE}>
          <Text style={styles.tileHeadline} numberOfLines={2}>
            {ad.headline}
          </Text>
        </NativeAsset>
      </View>
    </NativeAdView>
  );
}

type StoryAdSlideProps = {
  ad: LoadedAd;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
};

// Same layout and gestures as a person's story: tap left to go back, tap
// right to skip, the bar on top is this one slide. The button is the only
// part that opens the advertiser's link, so skipping can't open it by mistake.
export function StoryAdSlide({ ad, onPrevious, onNext, onClose }: StoryAdSlideProps) {
  return (
    <SafeAreaView style={styles.story} edges={["top", "bottom"]}>
      <NativeAdView nativeAd={ad} style={styles.flex}>
        <NativeMediaView style={StyleSheet.absoluteFill} resizeMode="contain" />

        <Pressable style={styles.leftZone} onPress={onPrevious} accessibilityLabel="Previous" />
        <Pressable style={styles.rightZone} onPress={onNext} accessibilityLabel="Next" />

        <View style={styles.storyChrome} pointerEvents="box-none">
          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
          <View style={styles.storyHeader} pointerEvents="box-none">
            {ad.icon ? (
              <NativeAsset assetType={NativeAssetType.ICON}>
                <Image source={{ uri: ad.icon.url }} style={styles.storyIcon} />
              </NativeAsset>
            ) : null}
            <View style={styles.storyIdentity}>
              <NativeAsset assetType={ad.advertiser ? NativeAssetType.ADVERTISER : NativeAssetType.HEADLINE}>
                <Text style={styles.storyName} numberOfLines={1}>
                  {ad.advertiser || ad.headline}
                </Text>
              </NativeAsset>
              <SponsoredLabel color="rgba(255,255,255,0.7)" />
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={26} color="#fff" />
            </Pressable>
          </View>
        </View>

        <View style={styles.storyFooter} pointerEvents="box-none">
          {ad.advertiser ? (
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <Text style={styles.storyHeadline} numberOfLines={2}>
                {ad.headline}
              </Text>
            </NativeAsset>
          ) : null}
          {ad.callToAction ? (
            <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
              <Text style={styles.storyCta}>{ad.callToAction}</Text>
            </NativeAsset>
          ) : null}
        </View>
      </NativeAdView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  sponsored: {
    fontFamily: Fonts.sans,
    fontSize: 12,
  },

  // Feed: mirrors CommitCard's card.
  card: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  cardIdentity: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
  },
  headline: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  body: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
  },
  cardMedia: {
    width: "100%",
    borderRadius: 8,
    overflow: "hidden",
  },
  cardCta: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    overflow: "hidden",
  },

  // Discover: same size as ExploreTile.
  tile: {
    overflow: "hidden",
  },
  tileBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  tileBadgeText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 10,
    color: "#fff",
  },
  tileCaption: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 8,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  tileHeadline: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    lineHeight: 15,
    color: "#fff",
  },

  // Stories: mirrors app/stories/[authorId].tsx.
  story: {
    flex: 1,
    backgroundColor: "#000",
  },
  leftZone: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: "30%",
  },
  rightZone: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "70%",
  },
  storyChrome: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  progressTrack: {
    height: 2.5,
    borderRadius: 1.5,
    marginHorizontal: 12,
    marginTop: 10,
    backgroundColor: "rgba(255,255,255,0.35)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    width: "100%",
    backgroundColor: "#fff",
  },
  storyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  storyIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  storyIdentity: {
    flex: 1,
    minWidth: 0,
  },
  storyName: {
    fontFamily: Fonts.sansSemiBold,
    color: "#fff",
  },
  storyFooter: {
    position: "absolute",
    left: 16,
    right: 16,
    // Clear of the AdChoices icon in the bottom-right corner.
    bottom: 28,
    gap: 12,
  },
  storyHeadline: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 16,
    lineHeight: 22,
    color: "#fff",
  },
  storyCta: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    textAlign: "center",
    paddingVertical: 12,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: "#fff",
    color: "#000",
  },
});
