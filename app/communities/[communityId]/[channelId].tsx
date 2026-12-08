import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import PostCard from "@/components/PostCard";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Post } from "@/types/post";

const ChannelScreen = () => {
  const { communityId, channelId, channelName, communityName } = useLocalSearchParams<{
    communityId: string;
    channelId: string;
    channelName?: string;
    communityName?: string;
  }>();
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [error, setError] = useState<string | null>(null);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const tintColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");

  // Guards against an older request's response landing after a newer one.
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    if (!communityId || !channelId) return;
    const requestId = ++requestIdRef.current;
    try {
      const data = await apiFetch<Post[]>(
        `/community/${communityId}/channel/${channelId}/posts`,
      );
      if (requestIdRef.current !== requestId) return;
      setPosts(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      if (requestIdRef.current !== requestId) return;
      setError(getErrorMessage(e, "Couldn't load this channel."));
    }
  }, [communityId, channelId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={24} color={mutedColor} />
          </Pressable>
          <View style={styles.headerTitle}>
            <ThemedText type="defaultSemiBold" numberOfLines={1}>
              {channelName ? `#${channelName}` : "Channel"}
            </ThemedText>
            {communityName ? (
              <ThemedText type="muted" numberOfLines={1}>
                {communityName}
              </ThemedText>
            ) : null}
          </View>
          {!error ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/communities/[communityId]/post",
                  params: { communityId, channelId },
                })
              }
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="New post"
            >
              <Ionicons name="create-outline" size={22} color={tintColor} />
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        {error ? (
          <ThemedText type="muted" style={[styles.error, { color: dangerColor }]}>
            {error}
          </ThemedText>
        ) : null}

        <FlatList
          data={posts}
          keyExtractor={(post) => post.id}
          style={styles.flex}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <PostCard data={item} />}
          ListEmptyComponent={
            error ? undefined : (
              <ThemedText type="muted" style={styles.empty}>
                No posts in this channel yet. Be the first.
              </ThemedText>
            )
          }
        />
      </ThemedView>
    </SafeAreaView>
  );
};

export default ChannelScreen;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    flex: 1,
  },
  headerSpacer: {
    width: 22,
  },
  error: {
    textAlign: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  listContent: {
    paddingTop: 16,
    paddingBottom: 24,
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
  },
});
