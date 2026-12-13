import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { VerificationBadge } from "@/components/VerificationBadge";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { PublicUser } from "@/types/user";

type Props = {
  username: string;
  kind: "followers" | "following";
  // The caller (app/profile/[username].tsx) already has the profile's id
  // from its own fetch -- passing it along skips this screen's otherwise-
  // redundant username-to-id lookup. Optional so a screen reached without
  // it (a deep link, say) still works, just with one extra round trip.
  userId?: string;
};

// Shared by app/profile/[username]/followers.tsx and .../following.tsx --
// same list UI, different endpoint and title, so there's one row-rendering
// implementation to keep in sync with Avatar/VerificationBadge changes
// instead of two.
export function FollowListScreen({ username, kind, userId }: Props) {
  const router = useRouter();
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");

  const [users, setUsers] = useState<PublicUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      // The backend route is user/:userId/{followers,following}, but a
      // username resolves the same way GET /user/:username does -- Prisma's
      // own findMany(where: { followingId: userId }) has no username
      // variant, so without a passed-in id this screen looks it up via the
      // public profile fetch first.
      const id = userId ?? (await apiFetch<{ id: string }>(`/user/${username}`)).id;
      const data = await apiFetch<PublicUser[]>(`/user/${id}/${kind}`);
      setUsers(data);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, `Couldn't load ${kind}.`));
    } finally {
      setLoaded(true);
    }
  }, [username, userId, kind]);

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
          <ThemedText type="defaultSemiBold">
            {kind === "followers" ? "Followers" : "Following"}
          </ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        {!loaded ? (
          <ActivityIndicator style={styles.loading} color={mutedColor} />
        ) : error ? (
          <ThemedText type="muted" style={styles.empty}>
            {error}
          </ThemedText>
        ) : (
          <FlatList
            data={users}
            keyExtractor={(u) => u.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push(`/profile/${item.username}`)}
                disabled={!item.username}
                style={[styles.row, { borderBottomColor: borderColor }]}
              >
                <Avatar size={40} uri={item.avatarUrl} />
                <View style={styles.rowText}>
                  <View style={styles.usernameRow}>
                    <ThemedText type="defaultSemiBold">@{item.username ?? "unnamed"}</ThemedText>
                    <VerificationBadge tier={item.verificationTier} />
                  </View>
                  {item.bio ? (
                    <ThemedText type="muted" numberOfLines={1}>
                      {item.bio}
                    </ThemedText>
                  ) : null}
                </View>
              </Pressable>
            )}
            ListEmptyComponent={
              <ThemedText type="muted" style={styles.empty}>
                {kind === "followers" ? "No followers yet." : "Not following anyone yet."}
              </ThemedText>
            }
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
  listContent: {
    paddingBottom: 24,
  },
  loading: {
    marginTop: 40,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  usernameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  empty: {
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 20,
  },
});
