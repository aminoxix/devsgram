import { useCallback, useState } from "react";
import { FlatList, Image, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import type { Post } from "@/types/post";
import type { Reel } from "@/types/reel";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [reels, setReels] = useState<Reel[]>([]);
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const dangerColor = useThemeColor({}, "danger");

  const loadPosts = useCallback(() => {
    apiFetch<Post[]>("/post/all")
      .then((data) => setPosts(Array.isArray(data) ? data : []))
      .catch(() => setPosts([]));
  }, []);

  const loadReels = useCallback(() => {
    apiFetch<Reel[]>("/reel/mine")
      .then((data) => setReels(Array.isArray(data) ? data : []))
      .catch(() => setReels([]));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPosts();
      loadReels();
    }, [loadPosts, loadReels]),
  );

  if (!user) {
    return null;
  }

  const publishedPosts = posts.filter((p) => p.published);
  const stats = [
    { label: "Posts", icon: "document-text-outline" as const, value: publishedPosts.length },
    { label: "Streak", icon: "flame-outline" as const, value: user.currentStreak },
    { label: "XP", icon: "trophy-outline" as const, value: user.xp },
  ];

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader
          title="Profile"
          right={
            <Pressable
              onPress={logout}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
            >
              <Ionicons name="log-out-outline" size={22} color={dangerColor} />
            </Pressable>
          }
        />
        <FlatList
          data={publishedPosts}
          keyExtractor={(post) => post.id}
          renderItem={({ item }) => <PostCard data={item} />}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.body}>
              <View style={styles.identity}>
                <Avatar size={56} />
                <View style={styles.identityText}>
                  <ThemedText type="defaultSemiBold">
                    @{user.username ?? "unnamed"}
                  </ThemedText>
                  <ThemedText type="muted" numberOfLines={2}>
                    {user.bio ?? user.email}
                  </ThemedText>
                </View>
              </View>

              <View style={[styles.statsRow, { borderColor }]}>
                {stats.map((stat) => (
                  <View key={stat.label} style={styles.statItem}>
                    <Ionicons name={stat.icon} size={18} color={mutedColor} />
                    <ThemedText type="mono" style={styles.statValue}>
                      {stat.value}
                    </ThemedText>
                    <ThemedText type="muted">{stat.label}</ThemedText>
                  </View>
                ))}
              </View>

              {reels.length > 0 ? (
                <View style={styles.reelsSection}>
                  <View style={styles.reelsHeader}>
                    <Ionicons name="film-outline" size={16} color={mutedColor} />
                    <ThemedText type="defaultSemiBold">Reels</ThemedText>
                  </View>
                  <View style={styles.reelsGrid}>
                    {reels.map((reel) => (
                      <Pressable
                        key={reel.id}
                        style={[styles.reelCell, { backgroundColor: borderColor }]}
                        onPress={() => router.push("/reels")}
                      >
                        {reel.thumbnailUrl ? (
                          <Image source={{ uri: reel.thumbnailUrl }} style={styles.reelThumbnail} />
                        ) : (
                          <Ionicons name="film-outline" size={22} color={mutedColor} />
                        )}
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <ThemedText type="muted" style={styles.empty}>
              No published posts yet.
            </ThemedText>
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
  listContent: {
    paddingBottom: 24,
  },
  body: {
    padding: 20,
    gap: 24,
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
  reelsSection: {
    gap: 10,
  },
  reelsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reelsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
  },
  reelCell: {
    // Three per row with 2px gaps: (100% - 2*gap) / 3.
    width: "32.5%",
    aspectRatio: 9 / 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  reelThumbnail: {
    width: "100%",
    height: "100%",
  },
  empty: {
    textAlign: "center",
    marginTop: 24,
  },
});
