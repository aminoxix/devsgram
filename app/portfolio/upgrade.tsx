import { Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";

// Where the "Portfolio" verification badge CTA sends a user who doesn't have
// a portfolio yet. The paid upgrade flow itself isn't built -- this is a
// placeholder landing spot so that entry point already exists and works.
export default function PortfolioUpgradeScreen() {
  const router = useRouter();
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const tintColor = useThemeColor({}, "tint");

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable onPress={() => router.replace("/profile")} hitSlop={8}>
            <ThemedText style={{ color: mutedColor }}>Done</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemiBold">Portfolio</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.body}>
          <Ionicons name="briefcase-outline" size={40} color={tintColor} />
          <ThemedText type="defaultSemiBold" style={styles.title}>
            Coming soon
          </ThemedText>
          <ThemedText type="muted" style={styles.description}>
            Verified portfolios are launching soon. Check back here to build yours and get the
            badge on your profile.
          </ThemedText>
        </View>
      </ThemedView>
    </SafeAreaView>
  );
}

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
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 10,
  },
  title: {
    fontSize: 17,
  },
  description: {
    textAlign: "center",
    lineHeight: 20,
  },
});
