import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Button } from "@/components/Button";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Fonts } from "@/constants/Typography";
import { useThemeColors } from "@/hooks/useThemeColors";
import { apiFetch, getErrorMessage, uploadAsset } from "@/lib/api";
import { confirmAsync } from "@/lib/dialogs";
import { Limits } from "@/constants/limits";

type Attachment = { url: string; name: string };

export default function NewCommitScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isDirty = title.length > 0 || content.length > 0 || attachments.length > 0;
  const busy = uploading || submitting !== null;
  const canSubmit = title.trim().length > 0 && !busy;

  const clear = () => {
    setTitle("");
    setContent("");
    setAttachments([]);
    setError(null);
  };

  const attachFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/*", "video/*", "audio/*"],
    });
    if (result.canceled || result.assets.length === 0) return;
    const picked = result.assets[0];
    setError(null);
    setUploading(true);
    try {
      const url = await uploadAsset(
        picked.uri,
        picked.name,
        picked.mimeType?.toLowerCase() ?? "application/octet-stream",
      );
      setAttachments((prev) => [...prev, { url, name: picked.name }]);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't attach that file."));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (published: boolean) => {
    if (!canSubmit) return;
    setError(null);
    setSubmitting(published ? "publish" : "draft");
    try {
      await apiFetch("/commit/create", {
        method: "POST",
        body: { title: title.trim(), content, assets: attachments.map((a) => a.url), published },
      });
      clear();
      router.replace(published ? "/" : "/profile");
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't save that commit. Try again."));
    } finally {
      setSubmitting(null);
    }
  };

  const discard = async () => {
    const ok = await confirmAsync({
      title: "Discard this commit?",
      message: "Your title, content and attachments will be cleared.",
      confirmText: "Discard",
      destructive: true,
    });
    if (ok) clear();
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader title="New commit" subtitle="Share a snippet, a TIL, a bug you fixed" />
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={insets.top}
        >
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.column}>
              <ThemedText type="muted">Title</ThemedText>
              <TextField
                value={title}
                onChangeText={setTitle}
                placeholder="What's this about?"
                maxLength={Limits.commitTitle}
                returnKeyType="next"
                accessibilityLabel="Title"
              />

              <ThemedText type="muted" style={styles.label}>
                Content
              </ThemedText>
              <TextField
                value={content}
                onChangeText={setContent}
                placeholder="Paste a snippet or write your thoughts…"
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                accessibilityLabel="Content"
                maxLength={Limits.commitContent}
                style={styles.contentInput}
              />

              <ThemedText type="muted" style={styles.label}>
                Attachments
              </ThemedText>
              {attachments.map((attachment) => (
                <View key={attachment.url} style={[styles.attachment, { borderColor: colors.border }]}>
                  <Ionicons name="document-attach-outline" size={16} color={colors.textMuted} />
                  <ThemedText numberOfLines={1} style={styles.attachmentName}>
                    {attachment.name}
                  </ThemedText>
                  <Pressable
                    onPress={() => setAttachments((prev) => prev.filter((a) => a.url !== attachment.url))}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${attachment.name}`}
                  >
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}
              <Button
                label={
                  uploading
                    ? "Uploading…"
                    : attachments.length >= Limits.commitAttachments
                      ? `Up to ${Limits.commitAttachments} attachments`
                      : "Attach image or file"
                }
                variant="outline"
                onPress={attachFile}
                disabled={busy || attachments.length >= Limits.commitAttachments}
                loading={uploading}
              />

              {error ? (
                <ThemedText type="muted" style={{ color: colors.danger }} accessibilityLiveRegion="polite">
                  {error}
                </ThemedText>
              ) : null}

              <View style={styles.actionsRow}>
                <Button
                  label="Save draft"
                  variant="outline"
                  onPress={() => submit(false)}
                  disabled={!canSubmit}
                  loading={submitting === "draft"}
                  style={styles.actionButton}
                />
                <Button
                  label="Publish"
                  onPress={() => submit(true)}
                  disabled={!canSubmit}
                  loading={submitting === "publish"}
                  style={styles.actionButton}
                />
              </View>
              <ThemedText type="muted" style={styles.hint}>
                Drafts are saved to your profile.
              </ThemedText>

              {isDirty ? (
                <Pressable onPress={discard} disabled={busy} accessibilityRole="button" style={styles.discard}>
                  <ThemedText type="link">Discard</ThemedText>
                </Pressable>
              ) : null}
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
  body: {
    padding: 20,
    paddingBottom: 48,
  },
  column: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    gap: 8,
  },
  label: {
    marginTop: 8,
  },
  contentInput: {
    height: 160,
    paddingTop: 12,
    textAlignVertical: "top",
    fontFamily: Fonts.mono,
    fontSize: 14,
  },
  attachment: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  attachmentName: {
    flex: 1,
    fontSize: 14,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
  hint: {
    textAlign: "center",
    fontSize: 12,
  },
  discard: {
    alignSelf: "center",
    marginTop: 12,
  },
});
