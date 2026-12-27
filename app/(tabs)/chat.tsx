import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { RowListSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { getConversationTitle, getOtherParticipants } from "@/utils/conversation";
import type { Conversation } from "@/types/conversation";
import { Layout } from "@/constants/Layout";

const Chat = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const tintColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");
  const router = useRouter();

  // Guards against an older request's response landing after a newer one
  // (e.g. a fast focus -> blur -> focus), so stale data can't win the race.
  const requestIdRef = useRef(0);

  const loadConversations = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    try {
      const data = await apiFetch<Conversation[]>("/conversation");
      if (requestIdRef.current !== requestId) return;
      setConversations(Array.isArray(data) ? data : []);
      setError(null);
      setLoaded(true);
    } catch (e) {
      if (requestIdRef.current !== requestId) return;
      setError(getErrorMessage(e, "Couldn't load your conversations."));
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      loadConversations();
    }, [loadConversations, user]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader
          title="Chat"
          subtitle="Direct messages with other devs"
          right={
            <Pressable
              onPress={() => router.push("/chat/new")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="New message"
            >
              <Ionicons name="create-outline" size={22} color={tintColor} />
            </Pressable>
          }
        />
        {error ? (
          <ThemedText type="muted" style={[styles.error, { color: dangerColor }]}>
            {error}
          </ThemedText>
        ) : null}
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          style={styles.flex}
          contentContainerStyle={[styles.listContent, Layout.readableColumn]}
          refreshing={refreshing}
          onRefresh={onRefresh}
          renderItem={({ item }) => {
            const title = getConversationTitle(item, user.id);
            const lastMessage = item.messages?.[0];
            // Group chats have multiple "other" participants; a single
            // avatar slot in this row only ever shows the first one, same
            // simplification getConversationTitle already makes (listing
            // every other participant's @name) for the title text.
            const others = getOtherParticipants(item, user.id);
            const avatarUrl = others[0]?.user.avatarUrl;
            // One-to-one threads carry who's on the other end, so the thread
            // can offer report/block for them before any message loads.
            const peer = others.length === 1 ? others[0].user : null;
            return (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/chat/[conversationId]",
                    params: {
                      conversationId: item.id,
                      title,
                      ...(peer?.username ? { peerId: peer.id, peerUsername: peer.username } : {}),
                    },
                  })
                }
                style={[styles.row, { borderBottomColor: borderColor }]}
              >
                <Avatar size={44} uri={avatarUrl} />
                <View style={styles.rowText}>
                  <ThemedText type="defaultSemiBold" numberOfLines={1}>
                    {title}
                  </ThemedText>
                  <ThemedText type="muted" numberOfLines={1}>
                    {lastMessage?.content ?? "No messages yet"}
                  </ThemedText>
                </View>
                {lastMessage ? (
                  <ThemedText type="muted" style={styles.timestamp}>
                    {formatRelativeTime(lastMessage.createdAt)}
                  </ThemedText>
                ) : null}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            loaded ? (
              <View style={styles.empty}>
                <Ionicons name="chatbubbles-outline" size={32} color={mutedColor} />
                <ThemedText type="muted" style={styles.emptyText}>
                  No conversations yet.
                </ThemedText>
              </View>
            ) : (
              <RowListSkeleton />
            )
          }
        />
      </ThemedView>
    </SafeAreaView>
  );
};

export default Chat;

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
    flexGrow: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  timestamp: {
    fontSize: 12,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyText: {
    textAlign: "center",
  },
});
