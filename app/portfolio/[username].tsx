import { useCallback, useState } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import type { Portfolio, PortfolioBlock } from "@/types/portfolio";

function BlockView({ block, borderColor }: { block: PortfolioBlock; borderColor: string }) {
  const accentColor = useThemeColor({}, "tint");

  switch (block.type) {
    case "TEXT":
      return <ThemedText style={styles.textBlock}>{String(block.content.text ?? "")}</ThemedText>;
    case "IMAGE":
      return (
        <View style={styles.imageBlock}>
          <Image source={{ uri: String(block.content.imageUrl ?? "") }} style={styles.image} />
          {block.content.caption ? (
            <ThemedText type="muted">{String(block.content.caption)}</ThemedText>
          ) : null}
        </View>
      );
    case "PROJECT_LINK":
      return (
        <Pressable
          onPress={() => Linking.openURL(String(block.content.url ?? ""))}
          style={[styles.linkBlock, { borderColor }]}
        >
          <Ionicons name="link-outline" size={16} color={accentColor} />
          <ThemedText type="link" numberOfLines={1} style={styles.linkText}>
            {String(block.content.label || block.content.url || "")}
          </ThemedText>
        </Pressable>
      );
    case "EMBED":
      return (
        <Pressable
          onPress={() => Linking.openURL(String(block.content.url ?? ""))}
          style={[styles.linkBlock, { borderColor }]}
        >
          <Ionicons name="code-slash-outline" size={16} color={accentColor} />
          <ThemedText type="link" numberOfLines={1} style={styles.linkText}>
            {String(block.content.url ?? "")}
          </ThemedText>
        </Pressable>
      );
  }
}

export default function PublicPortfolioScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (!username) {
      setPortfolio(null);
      setError(null);
      setLoaded(true);
      return;
    }
    try {
      const data = await apiFetch<Portfolio>(`/portfolio/${username}`);
      setPortfolio(data);
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setPortfolio(null);
        setError(null);
      } else {
        setError(getErrorMessage(e, "Couldn't load this portfolio."));
      }
    } finally {
      setLoaded(true);
    }
  }, [username]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={22} color={mutedColor} />
          </Pressable>
          <ThemedText type="defaultSemiBold">@{username}</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        {!loaded ? null : error ? (
          <ThemedText type="muted" style={styles.empty}>
            {error}
          </ThemedText>
        ) : !portfolio ? (
          <ThemedText type="muted" style={styles.empty}>
            This user hasn&apos;t built a portfolio yet.
          </ThemedText>
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            <ThemedText type="title">{portfolio.title}</ThemedText>
            {portfolio.blocks.map((block) => (
              <View key={block.id}>
                <BlockView block={block} borderColor={borderColor} />
              </View>
            ))}
          </ScrollView>
        )}
      </ThemedView>
    </SafeAreaView>
  );
}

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
    width: 22,
  },
  body: {
    padding: 20,
    gap: 16,
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
  },
  textBlock: {
    lineHeight: 22,
  },
  imageBlock: {
    gap: 6,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 10,
  },
  linkBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  linkText: {
    flex: 1,
  },
});
