import { useRef, useState } from "react";
import { Link, router } from "expo-router";
import { Pressable, StyleSheet, type TextInputInstance, View } from "react-native";

import { AuthFormLayout } from "@/components/AuthFormLayout";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { ThemedText } from "@/components/ThemedText";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/lib/api";

export default function LoginScreen() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const canSubmit = identifier.trim().length > 0 && password.length > 0 && !submitting;

  const onSubmit = async () => {
    if (!canSubmit) return;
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
    <AuthFormLayout
      title="devsgram"
      subtitle="Sign in to continue"
      error={error}
      footer={
        <View style={styles.footer}>
          <Link href="/signup" asChild>
            <Pressable accessibilityRole="link">
              <ThemedText type="link">Don&apos;t have an account? Sign up</ThemedText>
            </Pressable>
          </Link>
          <View style={styles.legalRow}>
            <Link href="/legal/privacy">
              <ThemedText type="muted">Privacy</ThemedText>
            </Link>
            <ThemedText type="muted">·</ThemedText>
            <Link href="/legal/terms">
              <ThemedText type="muted">Terms</ThemedText>
            </Link>
          </View>
        </View>
      }
    >
      <TextField
        value={identifier}
        onChangeText={setIdentifier}
        placeholder="Email or username"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
        accessibilityLabel="Email or username"
      />
      <TextField
        ref={passwordRef}
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        accessibilityLabel="Password"
      />
      <Button
        label="Sign in"
        onPress={onSubmit}
        disabled={!canSubmit}
        loading={submitting}
        style={styles.submit}
      />
    </AuthFormLayout>
  );
}

const styles = StyleSheet.create({
  submit: {
    marginTop: 8,
  },
  footer: {
    alignItems: "center",
    gap: 20,
    marginTop: 16,
  },
  legalRow: {
    flexDirection: "row",
    gap: 8,
  },
});
