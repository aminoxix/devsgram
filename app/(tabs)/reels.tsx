import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";

const Reels = () => {
  const mutedColor = useThemeColor({}, "textMuted");

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader title="Reels" subtitle="Short-form video, coming soon" />
        <View style={styles.empty}>
          <Ionicons name="film-outline" size={32} color={mutedColor} />
          <ThemedText type="muted" style={styles.emptyText}>
            Reels are on the roadmap — nothing to watch here yet.
          </ThemedText>
        </View>
      </ThemedView>
    </SafeAreaView>
  );
};

export default Reels;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 40,
  },
  emptyText: {
    textAlign: "center",
  },
});
