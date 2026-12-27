import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { BackHeader } from "@/components/BackHeader";
import { Button } from "@/components/Button";
import { ModerationMenuButton } from "@/components/ModerationMenu";
import { Avatar } from "@/components/Avatar";
import CommitCard from "@/components/CommitCard";
import { ProfileSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { VerificationBadge } from "@/components/VerificationBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import { FEATURES } from "@/lib/features";
import { unblockUser, useIsBlocked } from "@/lib/moderation";
import type { Commit } from "@/types/commit";
import type { PublicProfile } from "@/types/user";
import { Layout } from "@/constants/Layout";

// Another user's profile -- the logged-in user's own profile stays the
// "Profile" tab (app/(tabs)/profile.tsx), which has editing/logout/own-draft
// affordances this screen deliberately doesn't. Navigating here with your
// own username redirects there instead of showing a half-functional
// read-only copy of your own profile.
export default function PublicProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const { user: me } = useAuth();
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [commits, setCommits] = useState<Commit[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [blockedByMe, setBlockedByMe] = useState(false);
  const [unblocking, setUnblocking] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const isOwnProfile = !!me?.username && me.username === username;

  useEffect(() => {
    if (isOwnProfile) {
      router.replace("/(tabs)/profile");
    }
  }, [isOwnProfile, router]);

  const load = useCallback(async () => {
    if (!username || isOwnProfile) return;
    try {
      const [profileData, commitsData] = await Promise.all([
        apiFetch<PublicProfile>(`/user/${username}`),
        apiFetch<Commit[]>(`/commit/published/${username}`),
      ]);
      setProfile(profileData);
      setCommits(commitsData);
      setError(null);
      if (me) {
        apiFetch<{ isFollowing: boolean; blockedByMe: boolean }>(`/user/${username}/me-relationship`)
          .then((r) => {
            setIsFollowing(r.isFollowing);
            setBlockedByMe(r.blockedByMe);
          })
          .catch(() => {});
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setProfile(null);
        setError("User not found.");
      } else {
        setError(getErrorMessage(e, "Couldn't load this profile."));
      }
    } finally {
      setLoaded(true);
    }
  }, [username, isOwnProfile, me]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggleFollow = async () => {
    if (!profile || followBusy) return;
    const next = !isFollowing;
    // Optimistic -- rolled back on failure, same pattern CommitCard's like
    // toggle uses.
    setIsFollowing(next);
    setProfile((p) =>
      p ? { ...p, _count: { ...p._count, followers: p._count.followers + (next ? 1 : -1) } } : p,
    );
    setFollowBusy(true);
    try {
      await apiFetch(`/user/${profile.id}/follow`, { method: next ? "POST" : "DELETE" });
    } catch {
      setIsFollowing(!next);
      setProfile((p) =>
        p ? { ...p, _count: { ...p._count, followers: p._count.followers - (next ? 1 : -1) } } : p,
      );
    } finally {
      setFollowBusy(false);
    }
  };

  // Also true the moment a block lands from this screen's own menu (or a
  // commit card on it), before the relationship refetch comes back.
  const blockedThisSession = useIsBlocked(profile?.id);
  const isBlocked = blockedByMe || blockedThisSession;

  const unblock = async () => {
    if (!profile?.username || unblocking) return;
    setUnblocking(true);
    try {
      await unblockUser({ id: profile.id, username: profile.username });
      setBlockedByMe(false);
      await load();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't unblock this account."));
    } finally {
      setUnblocking(false);
    }
  };

  if (isOwnProfile) return null;

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <BackHeader
          title={`@${username}`}
          right={
            me && profile && !isBlocked ? (
              <ModerationMenuButton
                target={{ type: "USER", id: profile.id, owner: { id: profile.id, username: profile.username } }}
                size={22}
                onBlocked={() => {
                  setBlockedByMe(true);
                  setIsFollowing(false);
                  load();
                }}
              />
            ) : null
          }
        />

        {!loaded ? (
          <ProfileSkeleton />
        ) : error ? (
          <ThemedText type="muted" style={styles.empty}>
            {error}
          </ThemedText>
        ) : !profile ? null : (
          <FlatList
            data={isBlocked ? [] : commits}
            keyExtractor={(commit) => commit.id}
            renderItem={({ item }) => <CommitCard data={item} />}
            contentContainerStyle={[styles.listContent, Layout.readableColumn]}
            ListHeaderComponent={
              <View style={styles.body}>
                <View style={styles.identity}>
                  <Avatar size={56} uri={profile.avatarUrl} />
                  <View style={styles.identityText}>
                    <View style={styles.usernameRow}>
                      <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.username}>
                        @{profile.username}
                      </ThemedText>
                      <VerificationBadge tier={profile.verificationTier} />
                    </View>
                    {profile.bio ? <ThemedText type="muted" numberOfLines={2}>{profile.bio}</ThemedText> : null}
                  </View>
                </View>

                {me && isBlocked ? (
                  <View style={styles.blockedNotice}>
                    <ThemedText type="muted">
                      You blocked @{profile.username}. You won&apos;t see each other&apos;s commits, and they
                      can&apos;t message you.
                    </ThemedText>
                    <Button label="Unblock" variant="outline" loading={unblocking} onPress={unblock} />
                  </View>
                ) : me ? (
                  <Pressable
                    onPress={toggleFollow}
                    disabled={followBusy}
                    style={[
                      styles.followButton,
                      isFollowing
                        ? { borderWidth: StyleSheet.hairlineWidth, borderColor }
                        : { backgroundColor: accentColor },
                    ]}
                  >
                    <ThemedText
                      type="defaultSemiBold"
                      style={isFollowing ? undefined : { color: onAccentColor }}
                    >
                      {isFollowing ? "Following" : "Follow"}
                    </ThemedText>
                  </Pressable>
                ) : null}

                <View style={[styles.statsRow, { borderColor }]}>
                  <View style={styles.statItem}>
                    <ThemedText type="mono" style={styles.statValue}>
                      {profile._count.commits}
                    </ThemedText>
                    <ThemedText type="muted">Commits</ThemedText>
                  </View>
                  <Pressable
                    style={styles.statItem}
                    onPress={() =>
                      router.push({
                        pathname: "/profile/[username]/followers",
                        params: { username: username!, userId: profile.id },
                      })
                    }
                  >
                    <ThemedText type="mono" style={styles.statValue}>
                      {profile._count.followers}
                    </ThemedText>
                    <ThemedText type="muted">Followers</ThemedText>
                  </Pressable>
                  <Pressable
                    style={styles.statItem}
                    onPress={() =>
                      router.push({
                        pathname: "/profile/[username]/following",
                        params: { username: username!, userId: profile.id },
                      })
                    }
                  >
                    <ThemedText type="mono" style={styles.statValue}>
                      {profile._count.following}
                    </ThemedText>
                    <ThemedText type="muted">Following</ThemedText>
                  </Pressable>
                </View>

                {FEATURES.portfolio && profile.hasPortfolio ? (
                  <Pressable
                    onPress={() => router.push(`/portfolio/${username}`)}
                    style={[styles.portfolioButton, { borderColor }]}
                  >
                    <Ionicons name="briefcase-outline" size={16} color={mutedColor} />
                    <ThemedText type="defaultSemiBold">View portfolio</ThemedText>
                  </Pressable>
                ) : null}
              </View>
            }
            ListEmptyComponent={
              isBlocked ? undefined : (
                <ThemedText type="muted" style={styles.empty}>
                  No published commits yet.
                </ThemedText>
              )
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
  listContent: {
    paddingBottom: 24,
  },
  body: {
    padding: 20,
    gap: 16,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  usernameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  username: {
    flexShrink: 1,
  },
  followButton: {
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 8,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statItem: {
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 15,
  },
  portfolioButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
  empty: {
    textAlign: "center",
    marginTop: 24,
  },
  blockedNotice: {
    gap: 12,
  },
});
