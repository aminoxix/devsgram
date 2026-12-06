import { useState } from "react";
import { Link, router } from "expo-router";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/lib/api";

export default function LoginScreen() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const onSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      router.replace("/");
    } catch (e) {
      setError(getErrorMessage(e, "Something went wrong. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex}>
      <ThemedView style={styles.flex}>
        <View style={styles.body}>
          <ThemedText type="title">devsgram</ThemedText>
          <ThemedText type="muted" style={styles.subtitle}>
            Sign in to continue
          </ThemedText>

          <TextInput
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="Email or username"
            placeholderTextColor={mutedColor}
            autoCapitalize="none"
            autoComplete="username"
            style={[styles.input, { borderColor, color: textColor }]}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={mutedColor}
            secureTextEntry
            style={[styles.input, { borderColor, color: textColor }]}
          />

          {error ? (
            <ThemedText type="muted" style={{ color: dangerColor }}>
              {error}
            </ThemedText>
          ) : null}

          <Pressable
            onPress={onSubmit}
            disabled={submitting || !identifier || !password}
            style={[
              styles.primaryButton,
              { backgroundColor: accentColor, opacity: submitting || !identifier || !password ? 0.6 : 1 },
            ]}
          >
            <ThemedText style={{ color: onAccentColor }}>
              {submitting ? "Signing in…" : "Sign in"}
            </ThemedText>
          </Pressable>

          <Link href="/signup" asChild>
            <Pressable style={styles.linkRow}>
              <ThemedText type="link">Don&apos;t have an account? Sign up</ThemedText>
            </Pressable>
          </Link>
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
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  subtitle: {
    marginBottom: 16,
  },
  input: {
    height: 46,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  primaryButton: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 8,
  },
  linkRow: {
    alignItems: "center",
    marginTop: 16,
  },
});
