import { useCallback, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { CommunityDetail, CommunityMember } from "@/types/community";
import type { PublicLiveRoom } from "@/types/liveRoom";

const CommunityScreen = () => {
  const { communityId } = useLocalSearchParams<{ communityId: string }>();
  const router = useRouter();
  const [community, setCommunity] = useState<CommunityDetail | null>(null);
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [membershipPending, setMembershipPending] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [memberActionPending, setMemberActionPending] = useState(false);
  const [memberActionError, setMemberActionError] = useState<string | null>(null);
  const [liveRoom, setLiveRoom] = useState<PublicLiveRoom | null>(null);
  const [startingRoom, setStartingRoom] = useState(false);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const tintColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");
  const dangerColor = useThemeColor({}, "danger");

  const load = useCallback(async () => {
    if (!communityId) return;
    let data: CommunityDetail;
    try {
      data = await apiFetch<CommunityDetail>(`/community/${communityId}`);
      setCommunity(data);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't load this community."));
      return;
    }
    // Separate try/catches (run concurrently, since neither fetch depends
    // on the other) so one failing doesn't misreport as "the whole
    // community failed to load" when it actually loaded fine.
    if (data.myRole) {
      await Promise.all([
        (async () => {
          try {
            const list = await apiFetch<CommunityMember[]>(`/community/${communityId}/members`);
            setMembers(list);
            setMembersError(null);
          } catch (e) {
            setMembersError(getErrorMessage(e, "Couldn't load members."));
          }
        })(),
        (async () => {
          try {
            const room = await apiFetch<PublicLiveRoom | null>(`/community/${communityId}/live-room`);
            setLiveRoom(room);
          } catch {
            setLiveRoom(null);
          }
        })(),
      ]);
    } else {
      setMembers([]);
      setMembersError(null);
      setLiveRoom(null);
    }
  }, [communityId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const deleteCommunity = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/community/${communityId}`, { method: "DELETE" });
      router.replace("/communities");
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't delete this community."));
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  // Shared shell for both member actions: pending-guard, error reset,
  // always collapses the action menu on success, always clears the
  // pending flag. Each caller only supplies its own apiFetch call (plus a
  // local-state patch, since the response already has everything needed
  // to update `members` without a full reload) and its own error copy.
  const performMemberAction = async (action: () => Promise<void>, errorMessage: string) => {
    if (memberActionPending) return;
    setMemberActionPending(true);
    setMemberActionError(null);
    try {
      await action();
      setExpandedMemberId(null);
    } catch (e) {
      setMemberActionError(getErrorMessage(e, errorMessage));
    } finally {
      setMemberActionPending(false);
    }
  };

  const setMemberRole = (targetUserId: string, role: "MODERATOR" | "MEMBER") =>
    performMemberAction(async () => {
      await apiFetch(`/community/${communityId}/members/${targetUserId}`, {
        method: "PATCH",
        body: { role },
      });
      setMembers((prev) => prev.map((m) => (m.id === targetUserId ? { ...m, role } : m)));
    }, "Couldn't update that member's role.");

  const removeMember = (targetUserId: string) =>
    performMemberAction(async () => {
      await apiFetch(`/community/${communityId}/members/${targetUserId}`, { method: "DELETE" });
      setMembers((prev) => prev.filter((m) => m.id !== targetUserId));
      setCommunity((prev) =>
        prev ? { ...prev, _count: { memberships: prev._count.memberships - 1 } } : prev,
      );
    }, "Couldn't remove that member.");

  const startLiveRoom = async () => {
    if (startingRoom) return;
    setStartingRoom(true);
    try {
      const result = await apiFetch<{ roomId: string }>(`/community/${communityId}/live-room`, {
        method: "POST",
      });
      router.push({ pathname: "/live-room/[roomId]", params: { roomId: result.roomId } });
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't start a live room."));
    } finally {
      setStartingRoom(false);
    }
  };

  const toggleMembership = async () => {
    if (!community || membershipPending) return;
    setMembershipPending(true);
    try {
      await apiFetch(`/community/${communityId}/join`, {
        method: community.myRole ? "DELETE" : "POST",
      });
      await load();
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't update your membership."));
    } finally {
      setMembershipPending(false);
    }
  };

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
            {community?.name ?? "Community"}
          </ThemedText>
          <View style={styles.headerSpacer} />
        </View>

        {error ? (
          <ThemedText type="muted" style={[styles.message, { color: dangerColor }]}>
            {error}
          </ThemedText>
        ) : null}

        {community ? (
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.titleRow}>
              {community.visibility === "PRIVATE" ? (
                <Ionicons name="lock-closed-outline" size={14} color={mutedColor} />
              ) : null}
              <ThemedText type="muted">
                {community._count.memberships} member{community._count.memberships === 1 ? "" : "s"}
              </ThemedText>
            </View>

            {community.description ? (
              <ThemedText type="muted">{community.description}</ThemedText>
            ) : null}

            {community.myRole === "OWNER" ? (
              <View style={styles.ownerSection}>
                <View style={[styles.roleBadge, { borderColor }]}>
                  <ThemedText type="mono" style={styles.roleBadgeText}>
                    You own this community
                  </ThemedText>
                </View>
                {confirmingDelete ? (
                  <View style={styles.confirmRow}>
                    <ThemedText type="muted">
                      Delete this community? This can&apos;t be undone.
                    </ThemedText>
                    <View style={styles.confirmActions}>
                      <Pressable onPress={() => setConfirmingDelete(false)} hitSlop={8}>
                        <ThemedText type="link">Cancel</ThemedText>
                      </Pressable>
                      <Pressable onPress={deleteCommunity} disabled={deleting} hitSlop={8}>
                        <ThemedText
                          type="link"
                          style={{ color: dangerColor, opacity: deleting ? 0.6 : 1 }}
                        >
                          {deleting ? "Deleting…" : "Delete community"}
                        </ThemedText>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Pressable onPress={() => setConfirmingDelete(true)} hitSlop={8}>
                    <ThemedText type="link" style={{ color: dangerColor }}>
                      Delete community
                    </ThemedText>
                  </Pressable>
                )}
              </View>
            ) : (
              <Pressable
                onPress={toggleMembership}
                disabled={membershipPending}
                style={[
                  styles.membershipButton,
                  community.myRole
                    ? { borderWidth: StyleSheet.hairlineWidth, borderColor }
                    : { backgroundColor: tintColor },
                  { opacity: membershipPending ? 0.6 : 1 },
                ]}
              >
                <ThemedText style={community.myRole ? { color: textColor } : { color: onAccentColor }}>
                  {community.myRole ? "Leave" : "Join"}
                </ThemedText>
              </Pressable>
            )}

            {community.myRole ? (
              <>
                {liveRoom ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/live-room/[roomId]",
                        params: { roomId: liveRoom.id },
                      })
                    }
                    style={[styles.liveRoomBanner, { borderColor: dangerColor }]}
                  >
                    <View style={[styles.liveDot, { backgroundColor: dangerColor }]} />
                    <View style={styles.liveRoomInfo}>
                      <ThemedText type="defaultSemiBold">{liveRoom.title ?? "Live room"}</ThemedText>
                      <ThemedText type="muted" style={styles.liveRoomSubtitle}>
                        @{liveRoom.host.username ?? "unnamed"} ·{" "}
                        {liveRoom.speakerCount + liveRoom.listenerCount} listening
                      </ThemedText>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={mutedColor} />
                  </Pressable>
                ) : Platform.OS === "web" &&
                  (community.myRole === "OWNER" || community.myRole === "MODERATOR") ? (
                  <Pressable
                    onPress={startLiveRoom}
                    disabled={startingRoom}
                    style={[
                      styles.goLiveButton,
                      { borderWidth: StyleSheet.hairlineWidth, borderColor, opacity: startingRoom ? 0.6 : 1 },
                    ]}
                  >
                    <Ionicons name="radio-outline" size={16} color={textColor} />
                    <ThemedText>{startingRoom ? "Starting…" : "Go live"}</ThemedText>
                  </Pressable>
                ) : null}

                <ThemedText type="muted" style={styles.sectionHeading}>
                  Channels
                </ThemedText>
                <View style={styles.channelList}>
                  {community.channels.map((channel) => (
                    <Pressable
                      key={channel.id}
                      onPress={() =>
                        router.push({
                          pathname: "/communities/[communityId]/[channelId]",
                          params: {
                            communityId: community.id,
                            channelId: channel.id,
                            channelName: channel.name,
                            communityName: community.name,
                          },
                        })
                      }
                      style={[styles.channelRow, { borderColor }]}
                    >
                      <Ionicons name="chatbox-outline" size={16} color={mutedColor} />
                      <ThemedText type="mono">#{channel.name}</ThemedText>
                    </Pressable>
                  ))}
                </View>

                <ThemedText type="muted" style={styles.sectionHeading}>
                  Members
                </ThemedText>
                {membersError ? (
                  <ThemedText type="muted" style={{ color: dangerColor }}>
                    {membersError}
                  </ThemedText>
                ) : null}
                {memberActionError ? (
                  <ThemedText type="muted" style={{ color: dangerColor }}>
                    {memberActionError}
                  </ThemedText>
                ) : null}
                <View style={styles.memberList}>
                  {members.map((member) => {
                    // Owner or moderator manages members (matching the
                    // backend's removeMember bar), and never over the
                    // owner's own row (there's exactly one, and it's
                    // always the current viewer whenever myRole is OWNER).
                    const canModerate = community.myRole === "OWNER" || community.myRole === "MODERATOR";
                    const manageable = canModerate && member.role !== "OWNER";
                    const expanded = expandedMemberId === member.id;
                    return (
                      <View key={member.id}>
                        <Pressable
                          onPress={
                            manageable
                              ? () => setExpandedMemberId(expanded ? null : member.id)
                              : undefined
                          }
                          style={styles.memberRow}
                        >
                          <Avatar size={28} />
                          <ThemedText style={styles.memberName} numberOfLines={1}>
                            @{member.username ?? "unnamed"}
                          </ThemedText>
                          <ThemedText type="muted" style={styles.memberRole}>
                            {member.role.toLowerCase()}
                          </ThemedText>
                          {manageable ? (
                            <Ionicons
                              name={expanded ? "chevron-up" : "chevron-down"}
                              size={16}
                              color={mutedColor}
                            />
                          ) : null}
                        </Pressable>
                        {expanded ? (
                          <View style={styles.memberActions}>
                            {member.role === "MODERATOR" ? (
                              <Pressable
                                onPress={() => setMemberRole(member.id, "MEMBER")}
                                disabled={memberActionPending}
                                hitSlop={8}
                              >
                                <ThemedText type="link">Remove as moderator</ThemedText>
                              </Pressable>
                            ) : community.myRole === "OWNER" ? (
                              // Promoting is owner-only -- a moderator can
                              // demote a peer moderator (milder than the
                              // removal they can already do) but can't mint
                              // a new one.
                              <Pressable
                                onPress={() => setMemberRole(member.id, "MODERATOR")}
                                disabled={memberActionPending}
                                hitSlop={8}
                              >
                                <ThemedText type="link">Make moderator</ThemedText>
                              </Pressable>
                            ) : null}
                            <Pressable
                              onPress={() => removeMember(member.id)}
                              disabled={memberActionPending}
                              hitSlop={8}
                            >
                              <ThemedText type="link" style={{ color: dangerColor }}>
                                Remove from community
                              </ThemedText>
                            </Pressable>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </>
            ) : (
              <ThemedText type="muted" style={styles.joinPrompt}>
                Join this community to see its channels and members.
              </ThemedText>
            )}
          </ScrollView>
        ) : null}
      </ThemedView>
    </SafeAreaView>
  );
};

export default CommunityScreen;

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
  headerSpacer: {
    width: 24,
  },
  message: {
    textAlign: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  body: {
    padding: 20,
    gap: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  roleBadge: {
    alignSelf: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  roleBadgeText: {
    fontSize: 12,
  },
  ownerSection: {
    gap: 8,
    alignItems: "flex-start",
  },
  confirmRow: {
    gap: 8,
    alignItems: "flex-start",
  },
  confirmActions: {
    flexDirection: "row",
    gap: 20,
  },
  membershipButton: {
    alignSelf: "flex-start",
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sectionHeading: {
    textTransform: "uppercase",
    fontSize: 12,
    letterSpacing: 0.5,
    marginTop: 12,
  },
  channelList: {
    gap: 8,
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  memberList: {
    gap: 10,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  memberName: {
    flex: 1,
  },
  memberRole: {
    fontSize: 12,
  },
  memberActions: {
    flexDirection: "row",
    gap: 20,
    paddingLeft: 38,
    paddingBottom: 10,
  },
  joinPrompt: {
    marginTop: 12,
  },
  liveRoomBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveRoomInfo: {
    flex: 1,
    gap: 2,
  },
  liveRoomSubtitle: {
    fontSize: 12,
  },
  goLiveButton: {
    flexDirection: "row",
    alignSelf: "flex-start",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
