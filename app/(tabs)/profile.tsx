import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import type { Post } from "@/types/post";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const dangerColor = useThemeColor({}, "danger");

  const loadPosts = useCallback(() => {
    apiFetch<Post[]>("/post/all")
      .then((data) => setPosts(Array.isArray(data) ? data : []))
      .catch(() => setPosts([]));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPosts();
    }, [loadPosts]),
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
        <ScreenHeader title="Profile" />
        <FlatList
          data={publishedPosts}
          keyExtractor={(post) => post.id}
          renderItem={({ item }) => <PostCard data={item} />}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.body}>
              <View style={styles.identity}>
                <View style={[styles.avatar, { borderColor }]}>
                  <Ionicons name="person-outline" size={28} color={mutedColor} />
                </View>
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

              <Pressable onPress={logout} style={styles.signOutButton}>
                <ThemedText style={{ color: dangerColor }}>Sign out</ThemedText>
              </Pressable>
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
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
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
  signOutButton: {
    alignSelf: "flex-start",
  },
  empty: {
    textAlign: "center",
    marginTop: 24,
  },
});
