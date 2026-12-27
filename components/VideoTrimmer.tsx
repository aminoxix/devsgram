import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import * as VideoThumbnails from "expo-video-thumbnails";
import { VideoView } from "expo-video";

import { ThemedText } from "@/components/ThemedText";
import { Limits } from "@/constants/limits";
import { useClipPlayer } from "@/hooks/useClipPlayer";
import { useThemeColor } from "@/hooks/useThemeColor";

const FRAMES = 8;
const STRIP_HEIGHT = 56;
// A 30-second window on a long video would be too thin to grab.
const MIN_WINDOW_WIDTH = 48;
const STEP_S = 5;

type Props = {
  uri: string;
  durationS: number;
  /** "Loops" or "Stories", for the explanation. */
  what: string;
  onDone: (startS: number) => void;
  onCancel: () => void;
};

function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Shown for a video over the limit: slide the window over the part to keep. */
const VideoTrimmer = ({ uri, durationS, what, onDone, onCancel }: Props) => {
  const limit = Limits.videoSeconds;
  const lastStart = Math.max(0, durationS - limit);

  const [startS, setStartS] = useState(0);
  // The preview only jumps once the window is let go, so during a drag this is
  // also where the drag started.
  const [previewS, setPreviewS] = useState(0);
  const [stripWidth, setStripWidth] = useState(0);
  const [frames, setFrames] = useState<string[]>([]);

  const player = useClipPlayer(uri, previewS);

  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");

  useEffect(() => {
    let stopped = false;
    (async () => {
      for (let i = 0; i < FRAMES && !stopped; i++) {
        const time = Math.round(((i + 0.5) / FRAMES) * durationS * 1000);
        const frame = await VideoThumbnails.getThumbnailAsync(uri, { time, quality: 0.2 }).catch(() => null);
        if (!stopped) setFrames((all) => [...all, frame?.uri ?? ""]);
      }
    })();
    return () => {
      stopped = true;
    };
  }, [uri, durationS]);

  const windowWidth = Math.max(MIN_WINDOW_WIDTH, (limit / durationS) * stripWidth);
  const travel = Math.max(1, stripWidth - windowWidth);
  const left = lastStart > 0 ? (startS / lastStart) * travel : 0;

  const clamp = (seconds: number) => Math.min(lastStart, Math.max(0, seconds));
  const moveTo = (seconds: number) => {
    setStartS(clamp(seconds));
    setPreviewS(clamp(seconds));
  };

  const at = (translationX: number) => clamp(previewS + (translationX / travel) * lastStart);
  const drag = Gesture.Pan()
    .runOnJS(true)
    .onUpdate((event) => setStartS(at(event.translationX)))
    .onEnd((event) => moveTo(at(event.translationX)));

  return (
    <View style={styles.body}>
      <View style={styles.preview}>
        <VideoView player={player} style={styles.video} contentFit="contain" nativeControls={false} />
      </View>

      <View style={styles.text}>
        <ThemedText type="defaultSemiBold">Choose {limit} seconds</ThemedText>
        <ThemedText type="muted">
          {what} can be up to {limit} seconds. Slide the box to the part you want.
        </ThemedText>
      </View>

      <GestureDetector gesture={drag}>
        <View
          style={[styles.strip, { backgroundColor: borderColor }]}
          onLayout={(event) => setStripWidth(event.nativeEvent.layout.width)}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Part of the video to keep"
          accessibilityValue={{ text: `${clock(startS)} to ${clock(startS + limit)}` }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(event) =>
            moveTo(startS + (event.nativeEvent.actionName === "increment" ? STEP_S : -STEP_S))
          }
        >
          {frames.map((frame, i) => (
            <View key={i} style={styles.frame}>
              {frame ? <Image source={{ uri: frame }} style={styles.frameImage} /> : null}
            </View>
          ))}
          {stripWidth > 0 ? (
            <>
              <View style={[styles.outside, { left: 0, width: left }]} />
              <View style={[styles.outside, { left: left + windowWidth, right: 0 }]} />
              <View style={[styles.window, { left, width: windowWidth, borderColor: accentColor }]} />
            </>
          ) : null}
        </View>
      </GestureDetector>
      <View style={styles.times}>
        <ThemedText type="muted" style={styles.time}>
          {clock(startS)} – {clock(startS + limit)}
        </ThemedText>
        <ThemedText type="muted" style={styles.time}>
          {clock(durationS)} in total
        </ThemedText>
      </View>

      <Pressable
        onPress={() => onDone(startS)}
        style={[styles.button, { backgroundColor: accentColor }]}
        accessibilityRole="button"
      >
        <ThemedText style={{ color: onAccentColor }}>Use this part</ThemedText>
      </Pressable>
      <Pressable onPress={onCancel} accessibilityRole="button">
        <ThemedText style={[styles.cancel, { color: mutedColor }]}>Choose a different video</ThemedText>
      </Pressable>
    </View>
  );
};

export default VideoTrimmer;

const styles = StyleSheet.create({
  body: {
    flex: 1,
    padding: 20,
    gap: 12,
  },
  preview: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  video: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  text: {
    gap: 2,
  },
  strip: {
    height: STRIP_HEIGHT,
    borderRadius: 10,
    overflow: "hidden",
    flexDirection: "row",
  },
  frame: {
    width: `${100 / FRAMES}%`,
    height: "100%",
  },
  frameImage: {
    width: "100%",
    height: "100%",
  },
  outside: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  window: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderWidth: 3,
    borderRadius: 10,
  },
  times: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  time: {
    fontVariant: ["tabular-nums"],
  },
  button: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
  },
  cancel: {
    textAlign: "center",
  },
});
