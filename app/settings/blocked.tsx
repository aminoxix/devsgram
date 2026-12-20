import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";

import { Avatar } from "@/components/Avatar";
import { BackHeader } from "@/components/BackHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Layout } from "@/constants/Layout";
import { useThemeColors } from "@/hooks/useThemeColors";
import { getErrorMessage } from "@/lib/api";
import { fetchBlockedUsers, unblockUser, type BlockedUser } from "@/lib/moderation";

export default function BlockedAccountsScreen() {
  const colors = useThemeColors();
  const [users, setUsers] = useState<BlockedUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchBlockedUsers()
      .then((data) => {
        setUsers(data);
        setError(null);
      })
      .catch((e) => setError(getErrorMessage(e, "Couldn't load blocked accounts.")));
  }, []);

  useFocusEffect(load);

  const unblock = async (blocked: BlockedUser) => {
    if (!blocked.username || busyId) return;
    setBusyId(blocked.id);
    try {
      await unblockUser({ id: blocked.id, username: blocked.username });
      setUsers((prev) => prev?.filter((u) => u.id !== blocked.id) ?? null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't unblock this account."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <BackHeader title="Blocked accounts" fallbackHref="/settings" />
        {users === null && !error ? (
          <ActivityIndicator style={styles.loading} color={colors.textMuted} />
        ) : (
          <FlatList
            data={users ?? []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.list, Layout.formColumn]}
            ListHeaderComponent={
              <View style={styles.header}>
                <ThemedText type="muted">
                  Blocked accounts can&apos;t see your profile or content, or message you, and you won&apos;t
                  see theirs. They aren&apos;t told when you block or unblock them.
                </ThemedText>
                {error ? (
                  <ThemedText type="muted" style={{ color: colors.danger }} accessibilityLiveRegion="polite">
                    {error}
                  </ThemedText>
                ) : null}
              </View>
            }
            ListEmptyComponent={
              users ? (
                <ThemedText type="muted" style={styles.empty}>
                  You haven&apos;t blocked anyone.
                </ThemedText>
              ) : undefined
            }
            renderItem={({ item }) => (
              <View style={[styles.row, { borderBottomColor: colors.border }]}>
                <Avatar size={36} uri={item.avatarUrl} />
                <ThemedText style={styles.username} numberOfLines={1}>
                  @{item.username ?? "unknown"}
                </ThemedText>
                {busyId === item.id ? (
                  <ActivityIndicator color={colors.textMuted} />
                ) : (
                  <Pressable
                    onPress={() => unblock(item)}
                    disabled={!item.username || busyId !== null}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Unblock @${item.username}`}
                    style={({ pressed }) => [
                      styles.unblockButton,
                      { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <ThemedText type="defaultSemiBold" style={styles.unblockLabel}>
                      Unblock
                    </ThemedText>
                  </Pressable>
                )}
              </View>
            )}
          />
        )}
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  loading: {
    marginTop: 40,
  },
  list: {
    padding: 20,
  },
  header: {
    gap: 12,
    paddingBottom: 12,
  },
  empty: {
    textAlign: "center",
    marginTop: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  username: {
    flex: 1,
  },
  unblockButton: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  unblockLabel: {
    fontSize: 14,
  },
});
