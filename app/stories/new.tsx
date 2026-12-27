import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ImagePickerAsset } from "expo-image-picker";
import { VideoView } from "expo-video";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import PickingMedia from "@/components/PickingMedia";
import UploadStatus from "@/components/UploadStatus";
import VideoTrimmer from "@/components/VideoTrimmer";
import { Limits } from "@/constants/limits";
import { useClipPlayer } from "@/hooks/useClipPlayer";
import { useCloseSignal } from "@/hooks/useCloseSignal";
import { useMediaPicker } from "@/hooks/useMediaPicker";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { startUpload, startVideoUpload, type EarlyUpload } from "@/lib/earlyUpload";
import { extensionForMimeType as extensionFor, videoLengthCheck } from "@/lib/media";
import type { StoryMediaType } from "@/types/story";

type PickedMedia = {
  uri: string;
  mimeType: string;
  mediaType: StoryMediaType;
  /** Where the posted part of a longer video starts, in seconds. */
  startS?: number;
};

type LongVideo = { uri: string; mimeType: string; durationS: number };

const NewStory = () => {
  const goBack = useGoBack();
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [tooLong, setTooLong] = useState<LongVideo | null>(null);
  const [upload, setUpload] = useState<EarlyUpload | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const previewPlayer = useClipPlayer(media?.mediaType === "VIDEO" ? media.uri : null, media?.startS);

  // A file that's replaced, or left behind by closing the screen, isn't sent.
  useEffect(() => () => upload?.cancel(), [upload]);
  const closeSignal = useCloseSignal();

  const chooseVideo = (uri: string, mimeType: string, startS?: number) => {
    setTooLong(null);
    setMedia({ uri, mimeType, mediaType: "VIDEO", startS });
    setUpload(startVideoUpload(uri, "story", mimeType, startS));
  };

  const dropMedia = () => {
    setMedia(null);
    setUpload(null);
  };

  const handlePicked = ({ uri, type, duration, mimeType: pickedType }: ImagePickerAsset) => {
    setError(null);
    if (type !== "video") {
      const mimeType = pickedType ?? "image/jpeg";
      setMedia({ uri, mimeType, mediaType: "IMAGE" });
      setUpload(startUpload(uri, `story.${extensionFor(mimeType)}`, mimeType));
      return;
    }
    const mimeType = pickedType ?? "video/mp4";
    const durationS = duration ? duration / 1000 : null;
    const check = videoLengthCheck(durationS);
    if (check === "too-long") {
      setError(`Story videos can be up to ${Limits.videoSeconds} seconds. Choose a shorter one.`);
    } else if (check === "trim" && durationS) {
      setTooLong({ uri, mimeType, durationS });
    } else {
      chooseVideo(uri, mimeType);
    }
  };

  const { pick, picking } = useMediaPicker({
    mediaTypes: ["images", "videos"],
    what: "story",
    onPicked: handlePicked,
    onError: setError,
  });

  const submit = async () => {
    if (!media || !upload || submitting) return;
    const signal = closeSignal();
    setSubmitting(true);
    setError(null);
    try {
      const mediaUrl = await upload.finish();
      await apiFetch("/story/create", {
        method: "POST",
        body: { mediaUrl, mediaType: media.mediaType },
        signal,
      });
      if (signal?.aborted) return;
      goBack();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't post that story. Try again."));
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
          <ThemedText type="defaultSemiBold">New story</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        {tooLong ? (
          <VideoTrimmer
            uri={tooLong.uri}
            durationS={tooLong.durationS}
            what="Story videos"
            onDone={(startS) => chooseVideo(tooLong.uri, tooLong.mimeType, startS)}
            onCancel={() => setTooLong(null)}
          />
        ) : picking ? (
          <PickingMedia what="photo or video" />
        ) : !media ? (
          <View style={styles.pickBody}>
            {Platform.OS !== "web" ? (
              <Pressable onPress={() => pick("camera")} style={[styles.pickButton, { borderColor }]}>
                <ThemedText>Record a story</ThemedText>
              </Pressable>
            ) : null}
            <Pressable onPress={() => pick("library")} style={[styles.pickButton, { borderColor }]}>
              <ThemedText>Choose from library</ThemedText>
            </Pressable>
            <ThemedText type="muted">
              Videos up to {Limits.videoSeconds} seconds. You can trim a longer one.
            </ThemedText>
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

            {upload ? <UploadStatus upload={upload} /> : null}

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
            <Pressable onPress={dropMedia} disabled={submitting}>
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
