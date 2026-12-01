import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";

const STATS = [
  { label: "Posts", icon: "document-text-outline" as const },
  { label: "Streak", icon: "flame-outline" as const },
  { label: "XP", icon: "trophy-outline" as const },
];

export default function ProfileScreen() {
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader title="Profile" />
        <View style={styles.body}>
          <View style={styles.identity}>
            <View style={[styles.avatar, { borderColor }]}>
              <Ionicons name="person-outline" size={28} color={mutedColor} />
            </View>
            <View style={styles.identityText}>
              <ThemedText type="defaultSemiBold">Not signed in</ThemedText>
              <ThemedText type="muted">
                Sign in to see your posts, streak, and XP
              </ThemedText>
            </View>
          </View>

          <View style={[styles.statsRow, { borderColor }]}>
            {STATS.map((stat) => (
              <View key={stat.label} style={styles.statItem}>
                <Ionicons name={stat.icon} size={18} color={mutedColor} />
                <ThemedText type="mono" style={styles.statValue}>
                  {"—"}
                </ThemedText>
                <ThemedText type="muted">{stat.label}</ThemedText>
              </View>
            ))}
          </View>

          <View style={[styles.signInButton, { borderColor: accentColor }]}>
            <ThemedText type="link">Sign in</ThemedText>
          </View>
        </View>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  body: {
    padding: 20,
    gap: 24,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  identityText: {
    gap: 2,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statItem: {
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 15,
  },
  signInButton: {
    alignSelf: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
