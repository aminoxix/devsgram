import { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useAuth } from "@/contexts/AuthContext";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { getConversationTitle } from "@/utils/conversation";
import type { Conversation } from "@/types/conversation";
import type { PublicUser } from "@/types/user";

export default function NewConversation() {
  const router = useRouter();
  const goBack = useGoBack("/chat");
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, 300);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const dangerColor = useThemeColor({}, "danger");

  useEffect(() => {
    setLoading(query.trim().length > 0);
  }, [query]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    apiFetch<{ users: PublicUser[] }>(`/search?q=${encodeURIComponent(trimmed)}`)
      .then((data) => {
        if (cancelled) return;
        // You can't message yourself -- the backend rejects a single-participant
        // conversation, so filter the option out rather than let it error.
        setResults((data.users ?? []).filter((u) => u.id !== user?.id));
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, user?.id]);

  const startConversation = async (participant: PublicUser) => {
    if (startingId || !user) return;
    setStartingId(participant.id);
    setError(null);
    try {
      const conversation = await apiFetch<Conversation>("/conversation", {
        method: "POST",
        body: { participantIds: [participant.id] },
      });
      router.replace({
        pathname: "/chat/[conversationId]",
        params: {
          conversationId: conversation.id,
          title: getConversationTitle(conversation, user.id),
          ...(participant.username ? { peerId: participant.id, peerUsername: participant.username } : {}),
        },
      });
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't start that conversation."));
      setStartingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable
            onPress={goBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
          >
            <ThemedText style={{ color: mutedColor }}>Cancel</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemiBold">New message</ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.searchBar}>
          <View style={[styles.inputRow, { borderColor }]}>
            <Ionicons name="search-outline" size={18} color={mutedColor} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by username"
              placeholderTextColor={mutedColor}
              autoCapitalize="none"
              autoFocus
              style={[styles.input, { color: textColor }]}
            />
          </View>
        </View>

        {error ? (
          <ThemedText type="muted" style={[styles.message, { color: dangerColor }]}>
            {error}
          </ThemedText>
        ) : null}

        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => startConversation(item)}
              disabled={startingId !== null}
              style={[styles.row, { borderBottomColor: borderColor }]}
            >
              <Avatar size={36} uri={item.avatarUrl} />
              <ThemedText type="defaultSemiBold">@{item.username ?? "unnamed"}</ThemedText>
              {startingId === item.id ? (
                <ThemedText type="muted" style={styles.startingLabel}>
                  Starting…
                </ThemedText>
              ) : null}
            </Pressable>
          )}
          ListEmptyComponent={
            query.trim().length === 0 ? undefined : (
              <ThemedText type="muted" style={styles.message}>
                {loading ? "Searching…" : `No one found for "${query}".`}
              </ThemedText>
            )
          }
        />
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
    width: 50,
  },
  searchBar: {
    padding: 20,
    paddingBottom: 12,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  message: {
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  startingLabel: {
    marginLeft: "auto",
  },
});
