import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { VerificationBadge } from "@/components/VerificationBadge";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, uploadAsset } from "@/lib/api";
import { FEATURES } from "@/lib/features";
import { extensionForMimeType as extensionFor } from "@/lib/media";
import type { Portfolio } from "@/types/portfolio";
import type { Post } from "@/types/post";
import type { Reel } from "@/types/reel";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, refreshUser } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [reels, setReels] = useState<Reel[]>([]);
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const dangerColor = useThemeColor({}, "danger");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");

  const confirmLogout = () => {
    Alert.alert("Log out?", "You'll need to sign in again to use devsgram.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: logout },
    ]);
  };

  const changeAvatar = async () => {
    if (avatarUploading) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Photo library access is needed to change your avatar.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? "image/jpeg";
    setAvatarUploading(true);
    try {
      const avatarUrl = await uploadAsset(asset.uri, `avatar-${Date.now()}.${extensionFor(mimeType)}`, mimeType);
      await apiFetch("/user/me", { method: "PATCH", body: { avatarUrl } });
      await refreshUser();
    } catch {
      Alert.alert("Upload failed", "Couldn't update your avatar. Try again.");
    } finally {
      setAvatarUploading(false);
    }
  };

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

  const loadPortfolio = useCallback(() => {
    apiFetch<Portfolio | null>("/portfolio/me")
      .then(setPortfolio)
      .catch(() => setPortfolio(null));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPosts();
      loadReels();
      if (FEATURES.portfolio) loadPortfolio();
    }, [loadPosts, loadReels, loadPortfolio]),
  );

  if (!user) {
    return null;
  }

  const publishedPosts = posts.filter((p) => p.published);
  const stats = [
    { label: "Posts", icon: "document-text-outline" as const, value: publishedPosts.length },
    { label: "Reels", icon: "film-outline" as const, value: reels.length },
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
              onPress={confirmLogout}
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
                <Pressable onPress={changeAvatar} disabled={avatarUploading} accessibilityLabel="Change profile photo">
                  <Avatar size={56} uri={user?.avatarUrl} />
                  <View style={[styles.avatarEditBadge, { backgroundColor: accentColor }]}>
                    {avatarUploading ? (
                      <ActivityIndicator size="small" color={onAccentColor} />
                    ) : (
                      <Ionicons name="camera" size={12} color={onAccentColor} />
                    )}
                  </View>
                </Pressable>
                <View style={styles.identityText}>
                  <View style={styles.usernameRow}>
                    <ThemedText type="defaultSemiBold">
                      @{user.username ?? "unnamed"}
                    </ThemedText>
                    <VerificationBadge tier={user.verificationTier} allowUpgrade />
                  </View>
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

              {FEATURES.portfolio ? (
                <View style={[styles.portfolioSection, { borderColor }]}>
                  <View style={styles.portfolioHeader}>
                    <Ionicons name="briefcase-outline" size={16} color={mutedColor} />
                    <ThemedText type="defaultSemiBold">Portfolio</ThemedText>
                  </View>
                  {portfolio ? (
                    <>
                      <ThemedText type="muted" numberOfLines={1}>
                        {portfolio.title} · {portfolio.blocks.length}{" "}
                        {portfolio.blocks.length === 1 ? "block" : "blocks"}
                      </ThemedText>
                      <View style={styles.portfolioActions}>
                        <Pressable
                          onPress={() => router.push("/portfolio/edit")}
                          style={[styles.portfolioButton, { borderColor }]}
                        >
                          <ThemedText type="defaultSemiBold">Edit</ThemedText>
                        </Pressable>
                        {user.username ? (
                          <Pressable
                            onPress={() =>
                              router.push({
                                pathname: "/portfolio/[username]",
                                params: { username: user.username! },
                              })
                            }
                            style={[styles.portfolioButton, { borderColor }]}
                          >
                            <ThemedText type="defaultSemiBold">View public</ThemedText>
                          </Pressable>
                        ) : null}
                      </View>
                    </>
                  ) : (
                    <Pressable
                      onPress={() => router.push("/portfolio/edit")}
                      style={[styles.portfolioButton, styles.portfolioCreateButton, { backgroundColor: accentColor }]}
                    >
                      <ThemedText style={{ color: onAccentColor }}>Build your portfolio</ThemedText>
                    </Pressable>
                  )}
                </View>
              ) : null}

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
  avatarEditBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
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
  portfolioSection: {
    gap: 8,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  portfolioHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  portfolioActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2,
  },
  portfolioButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
  portfolioCreateButton: {
    borderWidth: 0,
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
