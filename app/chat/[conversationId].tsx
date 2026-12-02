import { useCallback, useRef, useState } from "react";
import {
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Message } from "@/types/conversation";

const POLL_INTERVAL_MS = 4000;
const MAX_MESSAGE_LENGTH = 2000;

export default function ConversationThread() {
  const { conversationId, title } = useLocalSearchParams<{
    conversationId: string;
    title?: string;
  }>();
  const { user } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const tintColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const surfaceColor = useThemeColor({}, "surface");
  const dangerColor = useThemeColor({}, "danger");

  // Guards against an older poll's response landing after a newer one (or
  // after a post-send resync), so stale data can never clobber fresher state.
  const requestIdRef = useRef(0);
  const isInitialLoadRef = useRef(true);
  const listRef = useRef<FlatList<Message>>(null);

  const loadMessages = useCallback(async () => {
    if (!conversationId) return;
    const requestId = ++requestIdRef.current;
    try {
      const data = await apiFetch<Message[]>(`/conversation/${conversationId}/messages`);
      if (requestIdRef.current !== requestId) return;
      setMessages(Array.isArray(data) ? data : []);
      setError(null);
      if (isInitialLoadRef.current) {
        isInitialLoadRef.current = false;
        requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: false }));
      }
    } catch (e) {
      if (requestIdRef.current !== requestId) return;
      setError(getErrorMessage(e, "Couldn't load this conversation."));
    }
  }, [conversationId]);

  useFocusEffect(
    useCallback(() => {
      loadMessages();
      const interval = setInterval(() => {
        // Don't burn battery/data polling while the app itself is backgrounded.
        if (AppState.currentState === "active") loadMessages();
      }, POLL_INTERVAL_MS);
      return () => clearInterval(interval);
    }, [loadMessages]),
  );

  const sendMessage = useCallback(async () => {
    const content = draft.trim();
    if (!content || !conversationId || sending || !user) return;
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage: Message = {
      id: tempId,
      conversationId,
      senderId: user.id,
      content,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMessage]);
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    setDraft("");
    setSending(true);
    setError(null);
    try {
      const sent = await apiFetch<Message>(`/conversation/${conversationId}/message`, {
        method: "POST",
        body: { content },
      });
      setMessages((prev) => prev.map((m) => (m.id === tempId ? sent : m)));
      // Resync with the server so a stale in-flight poll (issued before this
      // send) can't win the race and overwrite the message we just sent.
      loadMessages();
    } catch (e) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setError(getErrorMessage(e, "Couldn't send that message."));
      // Only restore the failed draft if the user hasn't since typed
      // something new -- otherwise this would clobber their new text.
      setDraft((current) => (current === "" ? content : current));
    } finally {
      setSending(false);
    }
  }, [conversationId, draft, loadMessages, sending, user]);

  if (!user) return null;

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
          <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.headerTitle}>
            {title || "Conversation"}
          </ThemedText>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            style={styles.flex}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isMine = item.senderId === user.id;
              return (
                <View style={[styles.bubbleRow, isMine ? styles.bubbleRowMine : undefined]}>
                  <View
                    style={[
                      styles.bubble,
                      isMine
                        ? { backgroundColor: tintColor }
                        : { backgroundColor: surfaceColor, borderColor, borderWidth: StyleSheet.hairlineWidth },
                    ]}
                  >
                    <ThemedText style={isMine ? { color: onAccentColor } : undefined}>
                      {item.content}
                    </ThemedText>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <ThemedText type="muted" style={styles.empty}>
                Say hello 👋
              </ThemedText>
            }
          />

          {error ? (
            <ThemedText type="muted" style={[styles.error, { color: dangerColor }]}>
              {error}
            </ThemedText>
          ) : null}

          <View style={[styles.inputRow, { borderTopColor: borderColor }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message"
              placeholderTextColor={mutedColor}
              style={[styles.input, { color: textColor }]}
              maxLength={MAX_MESSAGE_LENGTH}
              multiline
            />
            <Pressable
              onPress={sendMessage}
              disabled={!draft.trim() || sending}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Send"
            >
              <Ionicons
                name="arrow-up-circle"
                size={30}
                color={draft.trim() && !sending ? tintColor : mutedColor}
              />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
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
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    padding: 16,
    gap: 8,
  },
  bubbleRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  bubbleRowMine: {
    justifyContent: "flex-end",
  },
  bubble: {
    maxWidth: "80%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
  },
  error: {
    textAlign: "center",
    paddingBottom: 4,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    fontSize: 16,
  },
});
