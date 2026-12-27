import type { ComponentProps } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import Ionicons from "@expo/vector-icons/Ionicons";

import { BackHeader } from "@/components/BackHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAds } from "@/lib/ads";
import { confirmAsync } from "@/lib/dialogs";

type RowProps = {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  danger?: boolean;
  showChevron?: boolean;
};

function SettingsRow({ icon, label, onPress, danger, showChevron = true }: RowProps) {
  const colors = useThemeColors();
  const tone = danger ? colors.danger : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.border }]}
    >
      <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.textMuted} />
      <ThemedText style={[styles.rowLabel, { color: tone }]}>{label}</ThemedText>
      {showChevron ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

function SettingsGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useThemeColors();
  return (
    <View style={styles.group}>
      <ThemedText type="mono" style={[styles.groupTitle, { color: colors.textMuted }]}>
        {title}
      </ThemedText>
      <ThemedView variant="surface" style={styles.groupCard}>
        {children}
      </ThemedView>
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { privacyOptionsRequired, openPrivacyOptions } = useAds();
  const colors = useThemeColors();

  const confirmLogout = async () => {
    const ok = await confirmAsync({
      title: "Log out?",
      message: "You'll need to sign in again to use devsgram.",
      confirmText: "Log out",
      destructive: true,
    });
    if (ok) await logout();
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <BackHeader title="Settings" fallbackHref="/profile" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.column}>
            {user ? (
              <ThemedText type="muted" style={styles.signedInAs}>
                Signed in as {user.username ? `@${user.username}` : user.email}
              </ThemedText>
            ) : null}

            <SettingsGroup title="SAFETY">
              <SettingsRow
                icon="ban-outline"
                label="Blocked accounts"
                onPress={() => router.push("/settings/blocked")}
              />
            </SettingsGroup>

            {/* Only where the law requires a way to change ad consent (Google's
                consent form tells us); elsewhere there's nothing to change. */}
            {privacyOptionsRequired ? (
              <SettingsGroup title="PRIVACY">
                <SettingsRow icon="options-outline" label="Ad privacy choices" onPress={openPrivacyOptions} />
              </SettingsGroup>
            ) : null}

            <SettingsGroup title="ACCOUNT">
              <SettingsRow icon="log-out-outline" label="Log out" onPress={confirmLogout} showChevron={false} />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <SettingsRow
                icon="trash-outline"
                label="Delete account"
                danger
                onPress={() => router.push("/settings/delete-account")}
              />
            </SettingsGroup>

            <SettingsGroup title="LEGAL">
              <SettingsRow
                icon="shield-checkmark-outline"
                label="Privacy Policy"
                onPress={() => router.push("/legal/privacy")}
              />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <SettingsRow
                icon="document-text-outline"
                label="Terms of Service"
                onPress={() => router.push("/legal/terms")}
              />
            </SettingsGroup>

            <ThemedText type="mono" style={[styles.version, { color: colors.textMuted }]}>
              devsgram v{Constants.expoConfig?.version ?? "0.0.0"}
            </ThemedText>
          </View>
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    padding: 20,
    paddingBottom: 48,
  },
  column: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    gap: 24,
  },
  signedInAs: {
    textAlign: "center",
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    fontSize: 12,
    letterSpacing: 0.5,
    paddingHorizontal: 4,
  },
  groupCard: {
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
  },
  version: {
    textAlign: "center",
    fontSize: 12,
  },
});
