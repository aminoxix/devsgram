import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { useEvent } from "expo";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "./Avatar";
import { ThemedText } from "./ThemedText";
import { VerificationBadge } from "./VerificationBadge";
import { ModerationMenuButton } from "./ModerationMenu";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch } from "@/lib/api";
import { useIsBlocked } from "@/lib/moderation";
import type { Reel } from "@/types/reel";

type Props = {
  data: Reel;
  isActive: boolean;
  height: number;
};

const STARTS_MUTED = true;

const ReelCard = ({ data, isActive, height }: Props) => {
  const router = useRouter();
  const { user } = useAuth();
  const dangerColor = useThemeColor({}, "danger");
  const isOwn = !!user && data.Author.id === user.id;
  const authorBlocked = useIsBlocked(data.Author.id);

  // The player always has its real source -- toggling it between null and
  // data.videoUrl based on isActive (an earlier version of this) made
  // becoming active call player.replaceAsync() (async) and this card's own
  // play()/pause() effect fire in the same instant, racing an in-flight
  // source swap: play() could land before replaceAsync() resolved and get
  // silently dropped. isActive still gates play()/pause() below and which
  // view renders on top, just not the player's source.
  // TODO(perf): playback can still be slow to start. iOS now re-encodes to a
  // capped-bitrate MediumQuality .mp4 on upload instead of passing through
  // the raw 4K/HEVC capture (see reels/new.tsx) -- Android has no equivalent
  // yet, since expo-image-picker's videoExportPreset is iOS-only and a real
  // fix there needs a native transcoder (e.g. ffmpeg-kit), which needs a dev
  // client build rather than Expo Go. Remaining candidates, roughly in order
  // of expected impact: (1) an Android/ffmpeg-kit equivalent of the iOS
  // re-encode; (2) a CDN (Azure CDN/Front Door) in front of the blob account
  // to cut round-trip latency to the device; (3) real adaptive streaming
  // (HLS/DASH renditions generated at upload time) so a slow connection
  // drops to a lower-bitrate rendition instead of stalling on the one file;
  // (4) prefetch the next reel's video while the current one is still
  // playing.
  const player = useVideoPlayer(data.videoUrl, (p) => {
    p.loop = true;
    p.muted = STARTS_MUTED;
  });

  useEffect(() => {
    if (isActive && !authorBlocked) {
      player.play();
    } else {
      player.pause();
    }
  }, [isActive, authorBlocked, player]);

  // AVPlayer/ExoPlayer stream over HTTP range requests (Azure Blob serves
  // these by default) rather than waiting for the whole file -- playback
  // starts once enough is buffered, and the player automatically stalls and
  // resumes itself on a slow/dropped connection. status only reflects that
  // automatic stall; it doesn't drive it, so there's nothing to implement
  // for the resume itself, only the loading feedback during it.
  const { status } = useEvent(player, "statusChange", { status: player.status });
  const isBuffering = isActive && status === "loading";

  const [muted, setMuted] = useState(STARTS_MUTED);
  const toggleMute = () => {
    const next = !muted;
    player.muted = next;
    setMuted(next);
  };

  const [liked, setLiked] = useState(data.likedByMe);
  const [likeCount, setLikeCount] = useState(data._count.likes);

  useEffect(() => {
    setLiked(data.likedByMe);
    setLikeCount(data._count.likes);
  }, [data.id, data.likedByMe, data._count.likes]);

  const heartScale = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const toggleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => c + (nextLiked ? 1 : -1));
    heartScale.value = withSequence(withSpring(1.3, { damping: 8 }), withSpring(1));
    try {
      await apiFetch(`/reel/${data.id}/like`, { method: nextLiked ? "POST" : "DELETE" });
    } catch {
      setLiked(!nextLiked);
      setLikeCount((c) => c + (nextLiked ? -1 : 1));
    }
  };

  // Reels page at a fixed height, so a blocked author's reel keeps its slot
  // (returning null would shift every reel after it) until the feed refetches.
  if (authorBlocked) {
    return (
      <View style={[styles.blocked, { height }]}>
        <Ionicons name="ban-outline" size={28} color="#A1A1AA" />
        <ThemedText style={styles.blockedText}>You blocked @{data.Author.username ?? "this account"}</ThemedText>
      </View>
    );
  }

  return (
    <View style={{ height, width: "100%" }}>
      <Pressable style={StyleSheet.absoluteFill} onPress={toggleMute}>
        {isActive ? (
          <VideoView
            player={player}
            // `width`/`height: 100%` alongside the inset-based absoluteFill
            // isn't redundant -- on web, <video> is a CSS replaced element,
            // which (unlike a plain View) doesn't stretch to fill from
            // `inset: 0` alone; it falls back to its intrinsic size unless a
            // width/height is also set. Native RN layout has no such quirk.
            style={[StyleSheet.absoluteFill, styles.videoFill]}
            contentFit="cover"
            nativeControls={false}
          />
        ) : data.thumbnailUrl ? (
          <Image source={{ uri: data.thumbnailUrl }} style={[StyleSheet.absoluteFill, styles.videoFill]} />
        ) : null}
      </Pressable>

      {isBuffering ? (
        <View style={[StyleSheet.absoluteFill, styles.bufferingOverlay]} pointerEvents="none">
          <ActivityIndicator color="#fff" size="large" />
        </View>
      ) : null}

      {isActive ? (
        <View style={styles.muteBadge}>
          <Ionicons name={muted ? "volume-mute" : "volume-high"} size={14} color="#fff" />
        </View>
      ) : null}

      <View style={styles.bottomOverlay} pointerEvents="box-none">
        <Pressable
          style={styles.identityRow}
          disabled={!data.Author.username}
          onPress={() => router.push(`/profile/${data.Author.username}`)}
        >
          <Avatar size={28} uri={data.Author.avatarUrl} />
          <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.author}>
            @{data.Author.username ?? "unknown"}
          </ThemedText>
          <VerificationBadge tier={data.Author.verificationTier} />
        </Pressable>
        {data.caption ? (
          <ThemedText style={styles.caption} numberOfLines={3}>
            {data.caption}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.sideRail} pointerEvents="box-none">
        <Pressable
          onPress={toggleLike}
          hitSlop={10}
          style={styles.railItem}
          accessibilityRole="button"
          accessibilityLabel={liked ? "Unlike" : "Like"}
        >
          <Animated.View style={heartStyle}>
            <Ionicons
              name={liked ? "heart" : "heart-outline"}
              size={30}
              color={liked ? dangerColor : "#fff"}
            />
          </Animated.View>
          <ThemedText style={styles.railLabel}>{likeCount}</ThemedText>
        </Pressable>
        {user && !isOwn ? (
          <ModerationMenuButton
            target={{ type: "REEL", id: data.id, owner: { id: data.Author.id, username: data.Author.username } }}
            color="#fff"
            size={26}
            style={styles.railItem}
          />
        ) : null}
      </View>
    </View>
  );
};

export default ReelCard;

const styles = StyleSheet.create({
  videoFill: {
    width: "100%",
    height: "100%",
  },
  bufferingOverlay: {
    alignItems: "center",
    justifyContent: "center",
  },
  muteBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 14,
    padding: 6,
  },
  bottomOverlay: {
    position: "absolute",
    left: 16,
    right: 80,
    bottom: 28,
    gap: 6,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  author: {
    color: "#fff",
    flexShrink: 1,
  },
  caption: {
    color: "#fff",
  },
  sideRail: {
    position: "absolute",
    right: 16,
    bottom: 28,
    alignItems: "center",
    gap: 18,
  },
  railItem: {
    alignItems: "center",
    gap: 2,
  },
  blocked: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#000",
  },
  blockedText: {
    color: "#A1A1AA",
  },
  railLabel: {
    color: "#fff",
    fontSize: 12,
  },
});
