import { useEffect, useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as VideoThumbnails from "expo-video-thumbnails";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { apiFetch, getErrorMessage, uploadAsset } from "@/lib/api";
import { extensionForMimeType as extensionFor, VIDEO_EXPORT_PRESET } from "@/lib/media";
import type { Reel } from "@/types/reel";
import { Limits } from "@/constants/limits";

type PickedVideo = {
  uri: string;
  mimeType: string;
  fileName: string;
};

const NewReel = () => {
  const router = useRouter();
  const goBack = useGoBack("/reels");
  const [video, setVideo] = useState<PickedVideo | null>(null);
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const textColor = useThemeColor({}, "text");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const previewPlayer = useVideoPlayer(video?.uri ?? null, (p) => {
    p.loop = true;
    p.muted = true;
  });
  const { status: previewStatus } = useEvent(previewPlayer, "statusChange", {
    status: previewPlayer.status,
  });
  // Swapping the player's source after creation goes through expo-video's
  // async replaceAsync(), so play() has to wait until the new source is
  // actually ready -- calling it in the same tick as the swap (e.g. from the
  // `setup` callback above, which only runs once at creation) races the swap
  // and gets silently dropped.
  useEffect(() => {
    if (video && previewStatus === "readyToPlay") previewPlayer.play();
  }, [video?.uri, previewStatus, previewPlayer]);

  const handlePicked = async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? "video/mp4";
    // The picker's own fileName is `null` more often than not for a camera
    // recording or a library video on some Android ContentProviders, so this
    // can't just reuse it like the post composer's document picker does.
    setVideo({ uri: asset.uri, mimeType, fileName: asset.fileName ?? `reel.${extensionFor(mimeType)}` });
    setThumbnailUri(null);
    setError(null);

    // Native-only -- there's no server-side video processing in this
    // project (same "real but bounded" tradeoff the AI/challenge features
    // call out elsewhere), so the poster frame comes from the device that
    // picked the clip. A reel without one just shows no poster in the feed.
    if (Platform.OS !== "web") {
      try {
        const thumb = await VideoThumbnails.getThumbnailAsync(asset.uri, { time: 0 });
        setThumbnailUri(thumb.uri);
      } catch {
        // Thumbnail generation failing isn't fatal -- the reel still posts.
      }
    }
  };

  const recordVideo = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Camera access is needed to record a reel.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["videos"],
      videoMaxDuration: 60,
      videoExportPreset: VIDEO_EXPORT_PRESET,
    });
    await handlePicked(result);
  };

  const pickFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Photo library access is needed to pick a video.");
      return;
    }
    // iOS defaults to Passthrough (no re-encode), which can hand us a
    // multi-hundred-MB 4K/HEVC file straight off the device -- MediumQuality
    // re-encodes to a capped-bitrate H.264 .mp4 before we ever upload it,
    // which is most of why playback was slow to start. expo-image-picker
    // does this transcode itself (VideoUtils.swift), not through the
    // deprecated UIImagePickerController API, so it applies to both the
    // camera and the modern PHPicker-based library picker above. Android has
    // no equivalent option here -- videoExportPreset is iOS-only, and a real
    // fix there needs a native transcoder (e.g. ffmpeg-kit), which needs a
    // dev client build rather than Expo Go.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      videoExportPreset: VIDEO_EXPORT_PRESET,
    });
    await handlePicked(result);
  };

  const submit = async () => {
    if (!video || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const timestamp = Date.now();
      const [videoUrl, thumbnailUrl] = await Promise.all([
        uploadAsset(video.uri, `reel-${timestamp}.${extensionFor(video.mimeType)}`, video.mimeType),
        thumbnailUri
          ? uploadAsset(thumbnailUri, `reel-${timestamp}-thumb.jpg`, "image/jpeg")
          : Promise.resolve(undefined),
      ]);
      await apiFetch<Reel>("/reel/create", {
        method: "POST",
        body: { videoUrl, thumbnailUrl, caption: caption.trim() || undefined },
      });
      router.replace("/reels");
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't post that reel. Try again."));
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable onPress={goBack} hitSlop={8}>
            <ThemedText style={{ color: mutedColor }}>Cancel</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemiBold">New reel</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        {!video ? (
          <View style={styles.pickBody}>
            {Platform.OS !== "web" ? (
              <Pressable onPress={recordVideo} style={[styles.pickButton, { borderColor }]}>
                <ThemedText>Record a reel</ThemedText>
              </Pressable>
            ) : null}
            <Pressable onPress={pickFromLibrary} style={[styles.pickButton, { borderColor }]}>
              <ThemedText>Choose from library</ThemedText>
            </Pressable>
            {error ? (
              <ThemedText type="muted" style={{ color: dangerColor }}>
                {error}
              </ThemedText>
            ) : null}
          </View>
        ) : (
          // The caption input is multiline, so its own return key just
          // inserts a newline rather than submitting/dismissing -- tapping
          // anywhere else on the screen (the video preview, the background)
          // is the standard way to close the keyboard. Nested Pressables
          // (submit, discard) still get their own tap, since the most
          // specific responder wins.
          <Pressable style={styles.previewBody} onPress={Keyboard.dismiss}>
            <View style={styles.previewVideoWrapper}>
              <VideoView player={previewPlayer} style={styles.previewVideo} contentFit="cover" nativeControls={false} />
            </View>

            <TextInput
              value={caption}
              onChangeText={setCaption}
              maxLength={Limits.reelCaption}
              placeholder="Write a caption…"
              placeholderTextColor={mutedColor}
              multiline
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={Keyboard.dismiss}
              style={[styles.captionInput, { borderColor, color: textColor }]}
            />

            {error ? (
              <ThemedText type="muted" style={{ color: dangerColor }}>
                {error}
              </ThemedText>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={submitting}
              style={[styles.submitButton, { backgroundColor: accentColor, opacity: submitting ? 0.6 : 1 }]}
            >
              <ThemedText style={{ color: onAccentColor }}>
                {submitting ? "Posting…" : "Post reel"}
              </ThemedText>
            </Pressable>
            <Pressable onPress={() => setVideo(null)} disabled={submitting}>
              <ThemedText type="link" style={styles.discard}>
                Choose a different video
              </ThemedText>
            </Pressable>
          </Pressable>
        )}
      </ThemedView>
    </SafeAreaView>
  );
};

export default NewReel;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSpacer: {
    width: 50,
  },
  pickBody: {
    padding: 20,
    gap: 12,
  },
  pickButton: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  previewBody: {
    flex: 1,
    padding: 20,
    gap: 12,
  },
  previewVideoWrapper: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  previewVideo: {
    // Explicit width/height alongside flex:1 -- on web, <video> is a CSS
    // replaced element and a flex child's content-based intrinsic sizing
    // can still win over flex-grow for it (see the same issue on
    // ReelCard's absolutely-positioned video).
    flex: 1,
    width: "100%",
    height: "100%",
  },
  captionInput: {
    minHeight: 44,
    maxHeight: 90,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingTop: 12,
    fontSize: 15,
    textAlignVertical: "top",
  },
  submitButton: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
  },
  discard: {
    textAlign: "center",
  },
});
