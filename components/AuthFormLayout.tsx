import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColors } from "@/hooks/useThemeColors";

type Props = {
  title: string;
  subtitle: string;
  error: string | null;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthFormLayout({ title, subtitle, error, children, footer }: Props) {
  const colors = useThemeColors();

  return (
    <SafeAreaView style={styles.flex}>
      <ThemedView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.column}>
              <ThemedText type="title" accessibilityRole="header">
                {title}
              </ThemedText>
              <ThemedText type="muted" style={styles.subtitle}>
                {subtitle}
              </ThemedText>
              {children}
              {error ? (
                <ThemedText type="muted" style={{ color: colors.danger }} accessibilityLiveRegion="polite">
                  {error}
                </ThemedText>
              ) : null}
              {footer}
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
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  column: {
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
    gap: 10,
  },
  subtitle: {
    marginBottom: 16,
  },
});
