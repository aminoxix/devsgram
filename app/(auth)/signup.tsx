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

export default function SignupScreen() {
  const { register } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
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
      await register(email.trim(), password, username.trim() || undefined);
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
          <ThemedText type="title">Create account</ThemedText>
          <ThemedText type="muted" style={styles.subtitle}>
            Join devsgram
          </ThemedText>

          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor={mutedColor}
            autoCapitalize="none"
            style={[styles.input, { borderColor, color: textColor }]}
          />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={mutedColor}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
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
            disabled={submitting || !email || !password}
            style={[
              styles.primaryButton,
              { backgroundColor: accentColor, opacity: submitting || !email || !password ? 0.6 : 1 },
            ]}
          >
            <ThemedText style={{ color: onAccentColor }}>
              {submitting ? "Creating account…" : "Sign up"}
            </ThemedText>
          </Pressable>

          <Link href="/login" asChild>
            <Pressable style={styles.linkRow}>
              <ThemedText type="link">Already have an account? Sign in</ThemedText>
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
