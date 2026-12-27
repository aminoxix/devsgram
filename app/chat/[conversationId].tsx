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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { BackHeader } from "@/components/BackHeader";
import { ModerationMenuButton, ModerationSheet, type ModerationTarget } from "@/components/ModerationMenu";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Message } from "@/types/conversation";
import { Limits } from "@/constants/limits";

const POLL_INTERVAL_MS = 4000;

export default function ConversationThread() {
  const insets = useSafeAreaInsets();
  const { conversationId, title, peerId, peerUsername } = useLocalSearchParams<{
    conversationId: string;
    title?: string;
    peerId?: string;
    peerUsername?: string;
  }>();
  const { user } = useAuth();
  const goBack = useGoBack("/chat");
  // Set by long-pressing someone else's message: that message is what gets reported.
  const [reportedMessage, setReportedMessage] = useState<ModerationTarget | null>(null);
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

  // Route params when the thread was opened from the chat list; otherwise
  // (e.g. a shared link) whoever else has sent messages, as long as that's
  // a single person.
  const otherSenders = new Map(
    messages.filter((m) => m.senderId !== user.id && m.sender).map((m) => [m.senderId, m.sender!]),
  );
  const onlySender = otherSenders.size === 1 ? [...otherSenders.values()][0] : null;
  const peer =
    peerId && peerUsername
      ? { id: peerId, username: peerUsername }
      : onlySender
        ? { id: onlySender.id, username: onlySender.username }
        : null;

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <BackHeader
          title={title || "Conversation"}
          fallbackHref="/chat"
          right={
            peer ? (
              <ModerationMenuButton
                target={{ type: "USER", id: peer.id, owner: peer }}
                size={22}
                onBlocked={goBack}
              />
            ) : null
          }
        />
        {reportedMessage ? (
          <ModerationSheet
            target={reportedMessage}
            onClose={() => setReportedMessage(null)}
            onBlocked={goBack}
          />
        ) : null}

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          // The space above the safe area isn't part of this view's position.
          keyboardVerticalOffset={insets.top}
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
                  <Pressable
                    disabled={isMine}
                    delayLongPress={400}
                    onLongPress={() =>
                      setReportedMessage({
                        type: "MESSAGE",
                        id: item.id,
                        owner: { id: item.senderId, username: item.sender?.username ?? null },
                      })
                    }
                    accessibilityHint={isMine ? undefined : "Long press to report or block"}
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
                  </Pressable>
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
              maxLength={Limits.message}
              multiline
              accessibilityLabel="Message"
              onKeyPress={(e) => {
                // Desktop chat convention: Enter sends, Shift+Enter adds a line.
                if (Platform.OS !== "web") return;
                const { key, shiftKey, isComposing } = e.nativeEvent as {
                  key: string;
                  shiftKey?: boolean;
                  isComposing?: boolean;
                };
                // isComposing: Enter that confirms an IME candidate (CJK
                // input) must not send a half-typed message.
                if (key === "Enter" && !shiftKey && !isComposing) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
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
