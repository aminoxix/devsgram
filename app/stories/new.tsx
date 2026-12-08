import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage, uploadAsset } from "@/lib/api";
import { extensionForMimeType as extensionFor, VIDEO_EXPORT_PRESET } from "@/lib/media";
import type { StoryMediaType } from "@/types/story";

type PickedMedia = {
  uri: string;
  mimeType: string;
  mediaType: StoryMediaType;
};

const NewStory = () => {
  const router = useRouter();
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const previewPlayer = useVideoPlayer(
    media?.mediaType === "VIDEO" ? media.uri : null,
    (p) => {
      p.loop = true;
      p.muted = true;
    },
  );
  const { status: previewStatus } = useEvent(previewPlayer, "statusChange", {
    status: previewPlayer.status,
  });
  // Swapping the player's source after creation goes through expo-video's
  // async replaceAsync(), so play() has to wait until the new source is
  // actually ready -- calling it in the same tick as the swap (e.g. from the
  // `setup` callback above, which only runs once at creation) races the swap
  // and gets silently dropped.
  useEffect(() => {
    if (media?.mediaType === "VIDEO" && previewStatus === "readyToPlay") previewPlayer.play();
  }, [media?.uri, previewStatus, previewPlayer]);

  const handlePicked = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? (asset.type === "video" ? "video/mp4" : "image/jpeg");
    setMedia({ uri: asset.uri, mimeType, mediaType: asset.type === "video" ? "VIDEO" : "IMAGE" });
    setError(null);
  };

  const recordMedia = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Camera access is needed to add a story.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images", "videos"],
      videoMaxDuration: 15,
      videoExportPreset: VIDEO_EXPORT_PRESET,
    });
    handlePicked(result);
  };

  const pickFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Photo library access is needed to pick a story.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      videoExportPreset: VIDEO_EXPORT_PRESET,
    });
    handlePicked(result);
  };

  const submit = async () => {
    if (!media || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const mediaUrl = await uploadAsset(
        media.uri,
        `story-${Date.now()}.${extensionFor(media.mimeType)}`,
        media.mimeType,
      );
      await apiFetch("/story/create", {
        method: "POST",
        body: { mediaUrl, mediaType: media.mediaType },
      });
      router.back();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't post that story. Try again."));
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <ThemedText style={{ color: mutedColor }}>Cancel</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemiBold">New story</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        {!media ? (
          <View style={styles.pickBody}>
            {Platform.OS !== "web" ? (
              <Pressable onPress={recordMedia} style={[styles.pickButton, { borderColor }]}>
                <ThemedText>Record a story</ThemedText>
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
          <View style={styles.previewBody}>
            <View style={styles.previewWrapper}>
              {media.mediaType === "VIDEO" ? (
                <VideoView
                  player={previewPlayer}
                  style={styles.previewMedia}
                  contentFit="cover"
                  nativeControls={false}
                />
              ) : (
                <Image source={{ uri: media.uri }} style={styles.previewMedia} />
              )}
            </View>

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
              {submitting ? (
                <ActivityIndicator color={onAccentColor} />
              ) : (
                <ThemedText style={{ color: onAccentColor }}>Share to your story</ThemedText>
              )}
            </Pressable>
            <Pressable onPress={() => setMedia(null)} disabled={submitting}>
              <ThemedText type="link" style={styles.discard}>
                Choose something else
              </ThemedText>
            </Pressable>
          </View>
        )}
      </ThemedView>
    </SafeAreaView>
  );
};

export default NewStory;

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
  previewWrapper: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  previewMedia: {
    flex: 1,
    width: "100%",
    height: "100%",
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
