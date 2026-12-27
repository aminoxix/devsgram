import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { BackHeader } from "@/components/BackHeader";
import CommitCard from "@/components/CommitCard";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Commit } from "@/types/commit";

const ChannelScreen = () => {
  const { communityId, channelId, channelName, communityName } = useLocalSearchParams<{
    communityId: string;
    channelId: string;
    channelName?: string;
    communityName?: string;
  }>();
  const router = useRouter();
  const [commits, setCommits] = useState<Commit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const tintColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");

  // Guards against an older request's response landing after a newer one.
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    if (!communityId || !channelId) return;
    const requestId = ++requestIdRef.current;
    try {
      const data = await apiFetch<Commit[]>(
        `/community/${communityId}/channel/${channelId}/commits`,
      );
      if (requestIdRef.current !== requestId) return;
      setCommits(Array.isArray(data) ? data : []);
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
        <BackHeader
          title={channelName ? `#${channelName}` : "Channel"}
          subtitle={communityName ?? undefined}
          fallbackHref="/communities"
          right={
            !error ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/communities/[communityId]/commit",
                    params: { communityId, channelId },
                  })
                }
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="New commit"
              >
                <Ionicons name="create-outline" size={22} color={tintColor} />
              </Pressable>
            ) : null
          }
        />

        {error ? (
          <ThemedText type="muted" style={[styles.error, { color: dangerColor }]}>
            {error}
          </ThemedText>
        ) : null}

        <FlatList
          data={commits}
          keyExtractor={(commit) => commit.id}
          style={styles.flex}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <CommitCard data={item} />}
          ListEmptyComponent={
            error ? undefined : (
              <ThemedText type="muted" style={styles.empty}>
                No commits in this channel yet. Be the first.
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
