import { useRef, useState } from "react";
import { Link, router } from "expo-router";
import { Pressable, StyleSheet, type TextInputInstance } from "react-native";

import { AuthFormLayout } from "@/components/AuthFormLayout";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { ThemedText } from "@/components/ThemedText";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColors } from "@/hooks/useThemeColors";
import { getErrorMessage } from "@/lib/api";
import {
  USERNAME_MAX_LENGTH,
  USERNAME_RULE,
  hasDisallowedCharacter,
  isValidUsername,
  normalizeUsernameInput,
} from "@/lib/username";
import { Limits } from "@/constants/limits";

export default function SignupScreen() {
  const { register } = useAuth();
  const colors = useThemeColors();
  const [username, setUsername] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const [passwordTouched, setPasswordTouched] = useState(false);
  const usernameValid = isValidUsername(username);
  const showUsernameRule =
    username.length > 0 && !usernameValid && (usernameTouched || hasDisallowedCharacter(username));
  const passwordValid = password.length >= Limits.passwordMin;
  const canSubmit = usernameValid && email.trim().length > 0 && passwordValid && !submitting;

  const onSubmit = async () => {
    if (!canSubmit) return;
    setError(null);
    setSubmitting(true);
    try {
      await register(email.trim(), password, username);
      router.replace("/");
    } catch (e) {
      setError(getErrorMessage(e, "Something went wrong. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthFormLayout
      title="Create account"
      subtitle="Join devsgram"
      error={error}
      footer={
        <Link href="/login" asChild>
          <Pressable accessibilityRole="link" style={styles.footer}>
            <ThemedText type="link">Already have an account? Sign in</ThemedText>
          </Pressable>
        </Link>
      }
    >
      <TextField
        value={username}
        onChangeText={(text) => setUsername(normalizeUsernameInput(text))}
        onBlur={() => setUsernameTouched(true)}
        maxLength={USERNAME_MAX_LENGTH}
        placeholder="Username"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        submitBehavior="submit"
        accessibilityLabel="Username"
        accessibilityHint={USERNAME_RULE}
      />
      {showUsernameRule ? (
        <ThemedText
          type="muted"
          style={[styles.fieldHint, { color: colors.danger }]}
          accessibilityLiveRegion="polite"
        >
          Username must be {USERNAME_RULE}.
        </ThemedText>
      ) : null}
      <TextField
        ref={emailRef}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
        accessibilityLabel="Email"
      />
      <TextField
        ref={passwordRef}
        value={password}
        onChangeText={setPassword}
        onBlur={() => setPasswordTouched(true)}
        maxLength={Limits.passwordMax}
        placeholder="Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        accessibilityLabel="Password"
        accessibilityHint={`At least ${Limits.passwordMin} characters`}
      />
      <ThemedText
        type="muted"
        style={[
          styles.fieldHint,
          passwordTouched && password.length > 0 && !passwordValid ? { color: colors.danger } : null,
        ]}
      >
        At least {Limits.passwordMin} characters.
      </ThemedText>
      <ThemedText type="muted" style={styles.consent}>
        By signing up, you agree to the{" "}
        <Link href="/legal/terms">
          <ThemedText type="link" style={styles.consentLink}>
            Terms of Service
          </ThemedText>
        </Link>{" "}
        and acknowledge the{" "}
        <Link href="/legal/privacy">
          <ThemedText type="link" style={styles.consentLink}>
            Privacy Policy
          </ThemedText>
        </Link>
        .
      </ThemedText>
      <Button label="Sign up" onPress={onSubmit} disabled={!canSubmit} loading={submitting} />
    </AuthFormLayout>
  );
}

const styles = StyleSheet.create({
  fieldHint: {
    fontSize: 13,
    marginTop: -4,
  },
  consent: {
    marginTop: 4,
  },
  consentLink: {
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    alignItems: "center",
    marginTop: 16,
  },
});
