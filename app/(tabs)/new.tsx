import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import * as DocumentPicker from "expo-document-picker";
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
  const { control, handleSubmit } = useForm();
  const [assets, setAssets] = useState<string[]>([]);
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");

  const form = useForm<Post>({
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
      const file:
        | FormData
        | {
            uri: string;
            name: string;
            type: string;
          } = new FormData();
      if (!result.assets) return;
      const assets = result.assets[0];
      file.append("file", {
        uri: assets.uri,
        name: assets.name,
        type: assets.mimeType?.toLowerCase() ?? "",
      } as any);
      if (!assets) return;
      const response = await fetch(
        `${process.env.EXPO_PUBLIC_BACKEND_ENDPOINT}/asset/upload`,
        {
          method: "POST",
          body: JSON.stringify({
            fileName: assets.name,
          }),
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
      const url = await response.text();
      if (!url) return;
      const res = await fetch(url ?? "", {
        method: "PUT",
        body: file,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": String("type" in file ? file.type : ""),
          "x-ms-blob-type": "BlockBlob",
          mode: "no-cors",
        },
      });
      console.log(res.url);
      setAssets((prev) => [...prev, res.url]);
    } catch (e) {
      console.error(e);
    }
  };

  const onSubmit = (published: boolean) =>
    handleSubmit(async (data) => {
      try {
        const response = await fetch(
          `${process.env.EXPO_PUBLIC_BACKEND_ENDPOINT}/post/create`,
          {
            method: "POST",
            body: JSON.stringify({
              ...data,
              assets,
              published,
              authorId: "clxqfye9g00007cwxesm2v0mu",
            }),
            headers: {
              "Content-Type": "application/json",
              "Access-Control-Allow-Origin": "*",
            },
          },
        );
        const res = await response.text();
        console.log(res);
      } catch (e) {
        console.error(e);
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
          <Pressable onPress={() => form.reset()}>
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
