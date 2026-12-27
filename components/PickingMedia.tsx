import { ActivityIndicator, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";

/** Shown between choosing a file and the app having it. `what` is "video", for example. */
const PickingMedia = ({ what }: { what: string }) => {
  const color = useThemeColor({}, "icon");
  return (
    <View style={styles.body} accessibilityLiveRegion="polite">
      <ActivityIndicator color={color} />
      <ThemedText type="defaultSemiBold">Getting your {what}…</ThemedText>
      <ThemedText type="muted" style={styles.text}>
        A long one can take a moment, or more if it has to download first.
      </ThemedText>
    </View>
  );
};

export default PickingMedia;

const styles = StyleSheet.create({
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 40,
  },
  text: {
    textAlign: "center",
  },
});
