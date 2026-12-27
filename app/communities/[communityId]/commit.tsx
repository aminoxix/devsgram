import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { Limits } from "@/constants/limits";

const NewChannelCommit = () => {
  // communityId isn't read here (it's just this route's dynamic segment --
  // submit() only needs channelId, and the back button returns to the
  // already-mounted channel screen that has it).
  const { channelId } = useLocalSearchParams<{ channelId: string }>();
  const goBack = useGoBack("/communities");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const submit = async () => {
    if (!title.trim() || !content.trim() || submitting || !channelId) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch("/commit/create", {
        method: "POST",
        body: { title, content, assets: [], published: true, channelId },
      });
      // Pop back to the channel screen, which is still mounted with its own
      // title/community-name params intact and re-fetches on refocus --
      // simpler than replacing with a fresh instance we'd have to re-thread
      // those display-only params into.
      goBack();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't post that."));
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
          <ThemedText type="defaultSemiBold">New commit</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <ThemedText type="muted">Title</ThemedText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            maxLength={Limits.commitTitle}
            placeholder="Title"
            placeholderTextColor={mutedColor}
            style={[styles.input, { borderColor, color: textColor }]}
          />

          <ThemedText type="muted">Content</ThemedText>
          <TextInput
            value={content}
            onChangeText={setContent}
            maxLength={Limits.commitContent}
            placeholder="Share a snippet, a question, a TIL..."
            placeholderTextColor={mutedColor}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            style={[styles.input, styles.multilineInput, { borderColor, color: textColor }]}
          />

          {error ? (
            <ThemedText type="muted" style={{ color: dangerColor }}>
              {error}
            </ThemedText>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={!title.trim() || !content.trim() || submitting}
            style={[
              styles.submitButton,
              {
                backgroundColor: accentColor,
                opacity: !title.trim() || !content.trim() || submitting ? 0.6 : 1,
              },
            ]}
          >
            <ThemedText style={{ color: onAccentColor }}>
              {submitting ? "Posting…" : "Post"}
            </ThemedText>
          </Pressable>
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
};

export default NewChannelCommit;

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
    height: 120,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  submitButton: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 8,
  },
});
