import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage } from "@/lib/api";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Post } from "@/types/post";

const NewPost = () => {
  const [assets, setAssets] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const { control, handleSubmit, reset } = useForm<Post>({
    defaultValues: {
      title: "",
      content: "",
      assets: [],
      published: false,
    },
    mode: "onChange",
  });

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*", "video/*", "audio/*"],
      });
      if (!result.assets || result.assets.length === 0) return;
      const picked = result.assets[0];
      const contentType = picked.mimeType?.toLowerCase() ?? "application/octet-stream";

      const file = new FormData();
      file.append("file", {
        uri: picked.uri,
        name: picked.name,
        type: contentType,
      } as any);

      const uploadUrl = await apiFetch<string>("/asset/upload", {
        method: "POST",
        body: { fileName: picked.name },
      });
      if (!uploadUrl) return;
      await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": contentType,
          "x-ms-blob-type": "BlockBlob",
        },
      });
      // uploadUrl carries a short-lived write SAS token in its query string;
      // the blob's permanent, publicly-readable address is the URL without it.
      const permanentUrl = uploadUrl.split("?")[0];
      setAssets((prev) => [...prev, permanentUrl]);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't attach that file."));
    }
  };

  const onSubmit = (published: boolean) =>
    handleSubmit(async (data) => {
      setError(null);
      try {
        await apiFetch("/post/create", {
          method: "POST",
          body: { ...data, assets, published },
        });
        reset();
        setAssets([]);
        router.replace("/");
      } catch (e) {
        setError(getErrorMessage(e, "Couldn't save that post. Try again."));
      }
    });

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader title="New post" subtitle="Share a snippet, a TIL, a bug you fixed" />
        <ScrollView contentContainerStyle={styles.body}>
          <ThemedText type="muted">Title</ThemedText>
          <Controller
            control={control}
            name="title"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Title"
                placeholderTextColor={mutedColor}
                style={[styles.input, { borderColor, color: textColor }]}
              />
            )}
          />
          <ThemedText type="muted">Content</ThemedText>
          <Controller
            control={control}
            name="content"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Write your thoughts..."
                placeholderTextColor={mutedColor}
                multiline
                style={[styles.input, styles.multilineInput, { borderColor, color: textColor }]}
              />
            )}
          />
          <ThemedText type="muted">Assets</ThemedText>
          <Pressable
            onPress={pickDocument}
            style={[styles.secondaryButton, { borderColor }]}
          >
            <ThemedText>Pick document</ThemedText>
          </Pressable>

          {error ? (
            <ThemedText type="muted" style={{ color: dangerColor }}>
              {error}
            </ThemedText>
          ) : null}

          <ThemedView style={styles.actionsRow}>
            <Pressable
              onPress={() => onSubmit(false)()}
              style={[styles.secondaryButton, styles.actionButton, { borderColor }]}
            >
              <ThemedText>Save draft</ThemedText>
            </Pressable>
            <Pressable
              onPress={() => onSubmit(true)()}
              style={[styles.primaryButton, styles.actionButton, { backgroundColor: accentColor }]}
            >
              <ThemedText style={{ color: onAccentColor }}>Publish</ThemedText>
            </Pressable>
          </ThemedView>
          <Pressable onPress={() => reset()}>
            <ThemedText type="link" style={styles.discard}>
              Discard
            </ThemedText>
          </Pressable>
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
};

export default NewPost;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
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
  secondaryButton: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
  },
  primaryButton: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  discard: {
    textAlign: "center",
    marginTop: 16,
  },
});
