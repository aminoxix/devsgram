import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Link } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { BackHeader } from "@/components/BackHeader";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColors } from "@/hooks/useThemeColors";
import { getErrorMessage } from "@/lib/api";
import { confirmAsync } from "@/lib/dialogs";

const DELETED_ITEMS = [
  "Your profile, photo, bio and portfolio",
  "Every commit, loop, story and comment you've made",
  "Your likes, follows, streak, XP and challenge history",
  "Your messages, and one-to-one conversations you're in",
  "Photos, videos and files you've uploaded",
];

export default function DeleteAccountScreen() {
  const insets = useSafeAreaInsets();
  const { deleteAccount } = useAuth();
  const colors = useThemeColors();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const onDelete = async () => {
    if (!password || deleting) return;
    const ok = await confirmAsync({
      title: "Delete your account?",
      message: "This permanently deletes your account and everything in it. It can't be undone.",
      confirmText: "Delete",
      destructive: true,
    });
    if (!ok) return;

    setError(null);
    setDeleting(true);
    try {
      // On success the auth context signs out, and the auth gate takes the
      // user to the login screen; this screen unmounts with it.
      await deleteAccount(password);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't delete your account. Try again."));
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <BackHeader title="Delete account" fallbackHref="/settings" />
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={insets.top}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.column}>
              <Ionicons name="warning-outline" size={32} color={colors.danger} />
              <ThemedText type="subtitle">This can&apos;t be undone</ThemedText>
              <ThemedText type="muted">
                Deleting your account is immediate and permanent. We&apos;ll remove:
              </ThemedText>

              <View style={styles.list}>
                {DELETED_ITEMS.map((item) => (
                  <View key={item} style={styles.listRow}>
                    <Ionicons name="close" size={16} color={colors.danger} style={styles.listIcon} />
                    <ThemedText style={styles.listText}>{item}</ThemedText>
                  </View>
                ))}
              </View>

              <ThemedText type="muted">
                If you own a community, it passes to its longest-standing moderator or member, or is deleted
                if you&apos;re the only one in it. See the{" "}
                <Link href="/legal/privacy">
                  <ThemedText type="link" style={styles.inlineLink}>
                    Privacy Policy
                  </ThemedText>
                </Link>{" "}
                for details.
              </ThemedText>

              <View style={styles.form}>
                <ThemedText type="defaultSemiBold">Enter your password to confirm</ThemedText>
                <TextField
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (error) setError(null);
                  }}
                  placeholder="Password"
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={onDelete}
                  editable={!deleting}
                  accessibilityLabel="Password"
                />
                {error ? (
                  <ThemedText type="muted" style={{ color: colors.danger }} accessibilityLiveRegion="polite">
                    {error}
                  </ThemedText>
                ) : null}
                <Button
                  label="Delete my account"
                  variant="danger"
                  onPress={onDelete}
                  disabled={!password}
                  loading={deleting}
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
    gap: 12,
  },
  list: {
    gap: 8,
    marginVertical: 4,
  },
  listRow: {
    flexDirection: "row",
    gap: 10,
  },
  listIcon: {
    marginTop: 4,
  },
  listText: {
    flex: 1,
    fontSize: 15,
  },
  inlineLink: {
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    gap: 10,
    marginTop: 12,
  },
});
