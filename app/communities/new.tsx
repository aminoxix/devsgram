import { useState } from "react";
import { Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { CommunityDetail } from "@/types/community";
import { Limits } from "@/constants/limits";

const NewCommunity = () => {
  const router = useRouter();
  const goBack = useGoBack("/communities");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const community = await apiFetch<CommunityDetail>("/community", {
        method: "POST",
        body: {
          name: trimmed,
          description: description.trim() || undefined,
          visibility: isPrivate ? "PRIVATE" : "PUBLIC",
        },
      });
      router.replace({ pathname: "/communities/[communityId]", params: { communityId: community.id } });
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't create that community."));
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable onPress={goBack} hitSlop={8}>
            <ThemedText style={{ color: mutedColor }}>Cancel</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemiBold">New community</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.body}>
          <ThemedText type="muted">Name</ThemedText>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={Limits.communityName}
            placeholder="Rust Devs"
            placeholderTextColor={mutedColor}
            style={[styles.input, { borderColor, color: textColor }]}
          />

          <ThemedText type="muted">Description (optional)</ThemedText>
          <TextInput
            value={description}
            onChangeText={setDescription}
            maxLength={Limits.communityDescription}
            placeholder="What's this community about?"
            placeholderTextColor={mutedColor}
            multiline
            style={[styles.input, styles.multilineInput, { borderColor, color: textColor }]}
          />

          <View style={styles.visibilityRow}>
            <View style={styles.visibilityText}>
              <ThemedText type="defaultSemiBold">Private</ThemedText>
              <ThemedText type="muted">
                Hidden from browse/search unless you&apos;re already a member.
              </ThemedText>
            </View>
            <Switch value={isPrivate} onValueChange={setIsPrivate} />
          </View>

          {error ? (
            <ThemedText type="muted" style={{ color: dangerColor }}>
              {error}
            </ThemedText>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={!name.trim() || submitting}
            style={[
              styles.submitButton,
              { backgroundColor: accentColor, opacity: !name.trim() || submitting ? 0.6 : 1 },
            ]}
          >
            <ThemedText style={{ color: onAccentColor }}>
              {submitting ? "Creating…" : "Create community"}
            </ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    </SafeAreaView>
  );
};

export default NewCommunity;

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
    padding: 20,
    gap: 10,
  },
  input: {
    height: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    marginBottom: 8,
  },
  multilineInput: {
    height: 90,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  visibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  visibilityText: {
    flex: 1,
    gap: 2,
  },
  submitButton: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 8,
  },
});
