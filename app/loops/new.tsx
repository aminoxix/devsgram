import { useEffect, useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { ImagePickerAsset } from "expo-image-picker";
import * as VideoThumbnails from "expo-video-thumbnails";
import { VideoView } from "expo-video";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import PickingMedia from "@/components/PickingMedia";
import UploadStatus from "@/components/UploadStatus";
import VideoTrimmer from "@/components/VideoTrimmer";
import { useClipPlayer } from "@/hooks/useClipPlayer";
import { useCloseSignal } from "@/hooks/useCloseSignal";
import { useMediaPicker } from "@/hooks/useMediaPicker";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { startUpload, startVideoUpload, type EarlyUpload } from "@/lib/earlyUpload";
import { videoLengthCheck } from "@/lib/media";
import { Limits } from "@/constants/limits";

type PickedVideo = {
  uri: string;
  mimeType: string;
  /** Where the posted part of a longer video starts, in seconds. */
  startS?: number;
};

type LongVideo = Omit<PickedVideo, "startS"> & { durationS: number };

// The cover comes from the phone that picked the clip: nothing on the server
// processes video. A loop without one still posts, just with no cover.
async function startCoverUpload(videoUri: string, startS = 0): Promise<EarlyUpload | null> {
  if (Platform.OS === "web") return null;
  try {
    const cover = await VideoThumbnails.getThumbnailAsync(videoUri, { time: startS * 1000 });
    return startUpload(cover.uri, "cover.jpg", "image/jpeg");
  } catch {
    return null;
  }
}

const NewLoop = () => {
  const router = useRouter();
  const goBack = useGoBack("/loops");
  const [video, setVideo] = useState<PickedVideo | null>(null);
  const [tooLong, setTooLong] = useState<LongVideo | null>(null);
  const [videoUpload, setVideoUpload] = useState<EarlyUpload | null>(null);
  const [coverUpload, setCoverUpload] = useState<Promise<EarlyUpload | null> | null>(null);
  const [caption, setCaption] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const textColor = useThemeColor({}, "text");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const previewPlayer = useClipPlayer(video?.uri ?? null, video?.startS);

  // A video that's replaced, or left behind by closing the screen, isn't sent.
  useEffect(() => () => videoUpload?.cancel(), [videoUpload]);
  useEffect(() => () => void coverUpload?.then((cover) => cover?.cancel()), [coverUpload]);
  const closeSignal = useCloseSignal();

  const chooseVideo = (picked: PickedVideo) => {
    setTooLong(null);
    setVideo(picked);
    setVideoUpload(startVideoUpload(picked.uri, "loop", picked.mimeType, picked.startS));
    setCoverUpload(startCoverUpload(picked.uri, picked.startS));
  };

  const dropVideo = () => {
    setVideo(null);
    setVideoUpload(null);
    setCoverUpload(null);
  };

  const handlePicked = (asset: ImagePickerAsset) => {
    const picked = { uri: asset.uri, mimeType: asset.mimeType ?? "video/mp4" };
    const durationS = asset.duration ? asset.duration / 1000 : null;
    setError(null);
    const check = videoLengthCheck(durationS);
    if (check === "too-long") {
      setError(`Loops can be up to ${Limits.videoSeconds} seconds. Choose a shorter video.`);
    } else if (check === "trim" && durationS) {
      setTooLong({ ...picked, durationS });
    } else {
      chooseVideo(picked);
    }
  };

  const { pick, picking } = useMediaPicker({
    mediaTypes: ["videos"],
    what: "loop",
    onPicked: handlePicked,
    onError: setError,
  });

  const submit = async () => {
    if (!video || !videoUpload || submitting) return;
    const signal = closeSignal();
    setSubmitting(true);
    setError(null);
    try {
      const [videoUrl, thumbnailUrl] = await Promise.all([
        videoUpload.finish(),
        coverUpload?.then((cover) => cover?.finish()),
      ]);
      await apiFetch("/loop/create", {
        method: "POST",
        body: { videoUrl, thumbnailUrl, caption: caption.trim() || undefined },
        signal,
      });
      if (signal?.aborted) return;
      // Back to the tabs that are already open: replacing would add a second set.
      router.dismissTo({ pathname: "/loops", params: { posted: Date.now() } });
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't post that loop. Try again."));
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
          <ThemedText type="defaultSemiBold">New loop</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        {tooLong ? (
          <VideoTrimmer
            uri={tooLong.uri}
            durationS={tooLong.durationS}
            what="Loops"
            onDone={(startS) => chooseVideo({ uri: tooLong.uri, mimeType: tooLong.mimeType, startS })}
            onCancel={() => setTooLong(null)}
          />
        ) : picking ? (
          <PickingMedia what="video" />
        ) : !video ? (
          <View style={styles.pickBody}>
            {Platform.OS !== "web" ? (
              <Pressable onPress={() => pick("camera")} style={[styles.pickButton, { borderColor }]}>
                <ThemedText>Record a loop</ThemedText>
              </Pressable>
            ) : null}
            <Pressable onPress={() => pick("library")} style={[styles.pickButton, { borderColor }]}>
              <ThemedText>Choose from library</ThemedText>
            </Pressable>
            <ThemedText type="muted">Up to {Limits.videoSeconds} seconds. You can trim a longer video.</ThemedText>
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
          <Pressable style={styles.previewBody} onPress={Keyboard.dismiss} accessible={false}>
            <View style={styles.previewVideoWrapper}>
              <VideoView player={previewPlayer} style={styles.previewVideo} contentFit="cover" nativeControls={false} />
            </View>

            <TextInput
              value={caption}
              onChangeText={setCaption}
              maxLength={Limits.loopCaption}
              placeholder="Write a caption…"
              placeholderTextColor={mutedColor}
              multiline
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={Keyboard.dismiss}
              style={[styles.captionInput, { borderColor, color: textColor }]}
            />

            {videoUpload ? <UploadStatus upload={videoUpload} /> : null}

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
                {submitting ? "Posting…" : "Post loop"}
              </ThemedText>
            </Pressable>
            <Pressable onPress={dropVideo} disabled={submitting}>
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

export default NewLoop;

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
    // LoopCard's absolutely-positioned video).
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
