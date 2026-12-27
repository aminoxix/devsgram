import { useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";
import type { EarlyUpload, UploadState } from "@/lib/earlyUpload";

function describe(state: UploadState): string {
  if (state === "preparing") return "Preparing your video…";
  if (state === "done") return "Uploaded";
  if (state === "failed") return "The upload stopped. It starts again when you post.";
  if (state === 100) return "Finishing the upload…";
  return `Uploading… ${state}%`;
}

/** How far the upload of a picked file is, shown while the post is being written. */
const UploadStatus = ({ upload }: { upload: EarlyUpload }) => {
  const state = useSyncExternalStore(upload.subscribe, upload.getState);
  const trackColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const percent = typeof state === "number" ? state : state === "done" ? 100 : 0;

  return (
    <View style={styles.body}>
      <ThemedText type="muted" style={styles.text}>
        {describe(state)}
      </ThemedText>
      <View style={[styles.track, { backgroundColor: trackColor }]}>
        <View style={[styles.bar, { width: `${percent}%`, backgroundColor: accentColor }]} />
      </View>
    </View>
  );
};

export default UploadStatus;

const styles = StyleSheet.create({
  body: {
    gap: 6,
  },
  text: {
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 3,
    borderRadius: 2,
    overflow: "hidden",
  },
  bar: {
    height: "100%",
  },
});
