import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { DraftsSection } from "@/components/DraftsSection";
import CommitCard from "@/components/CommitCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { CommitListSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { VerificationBadge } from "@/components/VerificationBadge";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, uploadAsset } from "@/lib/api";
import { showAlert } from "@/lib/dialogs";
import { FEATURES } from "@/lib/features";
import { extensionForMimeType as extensionFor } from "@/lib/media";
import type { Portfolio } from "@/types/portfolio";
import type { Commit } from "@/types/commit";
import type { Loop } from "@/types/loop";
import { Layout } from "@/constants/Layout";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [commits, setCommits] = useState<Commit[]>([]);
  const [commitsLoaded, setCommitsLoaded] = useState(false);
  const [loops, setLoops] = useState<Loop[]>([]);
  const [loopsLoaded, setLoopsLoaded] = useState(false);
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");

  const changeAvatar = async () => {
    if (avatarUploading) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert("Permission needed", "Photo library access is needed to change your avatar.");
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
      showAlert("Upload failed", "Couldn't update your avatar. Try again.");
    } finally {
      setAvatarUploading(false);
    }
  };

  const loadCommits = useCallback(() => {
    apiFetch<Commit[]>("/commit/all")
      .then((data) => setCommits(Array.isArray(data) ? data : []))
      .catch(() => setCommits([]))
      .finally(() => setCommitsLoaded(true));
  }, []);

  const loadLoops = useCallback(() => {
    apiFetch<Loop[]>("/loop/mine")
      .then((data) => setLoops(Array.isArray(data) ? data : []))
      .catch(() => setLoops([]))
      .finally(() => setLoopsLoaded(true));
  }, []);

  const loadPortfolio = useCallback(() => {
    apiFetch<Portfolio | null>("/portfolio/me")
      .then(setPortfolio)
      .catch(() => setPortfolio(null));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCommits();
      loadLoops();
      if (FEATURES.portfolio) loadPortfolio();
    }, [loadCommits, loadLoops, loadPortfolio]),
  );

  if (!user) {
    return null;
  }

  const publishedCommits = commits.filter((p) => p.published);
  const drafts = commits.filter((p) => !p.published);
  const stats = [
    { label: "Commits", icon: "document-text-outline" as const, value: commitsLoaded ? publishedCommits.length : "–" },
    { label: "Loops", icon: "film-outline" as const, value: loopsLoaded ? loops.length : "–" },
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
              onPress={() => router.push("/settings")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <Ionicons name="settings-outline" size={22} color={accentColor} />
            </Pressable>
          }
        />
        <FlatList
          data={publishedCommits}
          keyExtractor={(commit) => commit.id}
          renderItem={({ item }) => <CommitCard data={item} onDeleted={loadCommits} />}
          contentContainerStyle={[styles.listContent, Layout.readableColumn]}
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

              <DraftsSection drafts={drafts} onChanged={loadCommits} />

              {loops.length > 0 ? (
                <View style={styles.loopsSection}>
                  <View style={styles.loopsHeader}>
                    <Ionicons name="film-outline" size={16} color={mutedColor} />
                    <ThemedText type="defaultSemiBold">Loops</ThemedText>
                  </View>
                  <View style={styles.loopsGrid}>
                    {loops.map((loop) => (
                      <Pressable
                        key={loop.id}
                        style={[styles.loopCell, { backgroundColor: borderColor }]}
                        onPress={() => router.push(`/loop/${loop.id}`)}
                        accessibilityRole="link"
                        accessibilityLabel={loop.caption ? `Loop: ${loop.caption}` : "Loop"}
                      >
                        {loop.thumbnailUrl ? (
                          <Image source={{ uri: loop.thumbnailUrl }} style={styles.loopThumbnail} />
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
            commitsLoaded ? (
              <ThemedText type="muted" style={styles.empty}>
                No published commits yet.
              </ThemedText>
            ) : (
              <CommitListSkeleton count={2} />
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
  loopsSection: {
    gap: 10,
  },
  loopsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  loopsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
  },
  loopCell: {
    // Three per row with 2px gaps: (100% - 2*gap) / 3.
    width: "32.5%",
    aspectRatio: 9 / 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  loopThumbnail: {
    width: "100%",
    height: "100%",
  },
  empty: {
    textAlign: "center",
    marginTop: 24,
  },
});
