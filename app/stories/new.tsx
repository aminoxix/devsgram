import { useRef, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { VideoView } from "expo-video";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import VideoTrimmer from "@/components/VideoTrimmer";
import { Limits } from "@/constants/limits";
import { useClipPlayer } from "@/hooks/useClipPlayer";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { startUpload, startVideoUpload, type EarlyUpload } from "@/lib/earlyUpload";
import { extensionForMimeType as extensionFor, VIDEO_PICKER_OPTIONS, videoLengthCheck } from "@/lib/media";
import type { StoryMediaType } from "@/types/story";

type PickedMedia = {
  uri: string;
  mimeType: string;
  mediaType: StoryMediaType;
  /** Where the posted part of a video starts, in seconds. */
  startS: number;
};

type LongVideo = { uri: string; mimeType: string; durationS: number };

const NewStory = () => {
  const goBack = useGoBack();
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [tooLong, setTooLong] = useState<LongVideo | null>(null);
  const upload = useRef<EarlyUpload | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const previewPlayer = useClipPlayer(media?.mediaType === "VIDEO" ? media.uri : null, media?.startS);

  const chooseVideo = (uri: string, mimeType: string, startS: number) => {
    setTooLong(null);
    setMedia({ uri, mimeType, mediaType: "VIDEO", startS });
    upload.current = startVideoUpload(uri, "story", mimeType, startS);
  };

  const handlePicked = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || result.assets.length === 0) return;
    const { uri, type, duration, mimeType: pickedType } = result.assets[0];
    setError(null);
    if (type !== "video") {
      const mimeType = pickedType ?? "image/jpeg";
      setMedia({ uri, mimeType, mediaType: "IMAGE", startS: 0 });
      upload.current = startUpload(uri, `story.${extensionFor(mimeType)}`, mimeType);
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
      chooseVideo(uri, mimeType, 0);
    }
  };

  const recordMedia = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Camera access is needed to add a story.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images", "videos"],
      ...VIDEO_PICKER_OPTIONS,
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
      ...VIDEO_PICKER_OPTIONS,
    });
    handlePicked(result);
  };

  const submit = async () => {
    if (!media || !upload.current || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const mediaUrl = await upload.current.finish();
      await apiFetch("/story/create", {
        method: "POST",
        body: { mediaUrl, mediaType: media.mediaType },
      });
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
        ) : !media ? (
          <View style={styles.pickBody}>
            {Platform.OS !== "web" ? (
              <Pressable onPress={recordMedia} style={[styles.pickButton, { borderColor }]}>
                <ThemedText>Record a story</ThemedText>
              </Pressable>
            ) : null}
            <Pressable onPress={pickFromLibrary} style={[styles.pickButton, { borderColor }]}>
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
