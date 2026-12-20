import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useGoBack } from "@/hooks/useGoBack";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import { connectToLiveRoom, type LiveRoomConnection } from "@/lib/liveRoomClient";
import { canPublishRole, type LiveRoomJoinResult, type LiveRoomRole, type LiveRoomRosterEntry } from "@/types/liveRoom";

const ROSTER_POLL_MS = 3000;
const AVATAR_SIZE = 56;

// A pulsing ring around a speaker's avatar, driven by LiveKit's own
// audio-level-based active-speaker detection (not the roster's static
// SPEAKER/HOST role) so it only lights up while someone is actually talking.
const SpeakingRing = ({ speaking, color }: { speaking: boolean; color: string }) => {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!speaking) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 550,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 550,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [speaking, pulse]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.speakingRing,
        {
          borderColor: color,
          opacity: speaking ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) : 0,
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }],
        },
      ]}
    />
  );
};

const LiveRoomScreen = () => {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const goBack = useGoBack("/communities");
  const { user } = useAuth();
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const dangerColor = useThemeColor({}, "danger");
  const tintColor = useThemeColor({}, "tint");
  const onAccentColor = useThemeColor({}, "onAccent");

  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [role, setRole] = useState<LiveRoomRole | null>(null);
  const [roster, setRoster] = useState<LiveRoomRosterEntry[]>([]);
  const [raisingHand, setRaisingHand] = useState(false);
  const [leavingOrEnding, setLeavingOrEnding] = useState(false);
  const [actionPendingId, setActionPendingId] = useState<string | null>(null);
  const [speakingIds, setSpeakingIds] = useState<Set<string>>(new Set());

  const connectionRef = useRef<LiveRoomConnection | null>(null);
  const roleRef = useRef<LiveRoomRole | null>(null);
  const leftRef = useRef(false);
  const unsubscribeActiveSpeakersRef = useRef<(() => void) | null>(null);

  // Server-side permission grants (RoomServiceClient.updateParticipant) don't
  // make the already-connected LiveKit client start/stop publishing on their
  // own -- that still needs an explicit setMicrophoneEnabled call here, which
  // is why a role change detected by the roster poll (not just the initial
  // join) has to react the same way.
  const applyRoleChange = useCallback(async (next: LiveRoomRole) => {
    const prev = roleRef.current;
    roleRef.current = next;
    setRole(next);
    if (prev === next || !connectionRef.current) return;
    try {
      await connectionRef.current.setCanPublish(canPublishRole(next));
    } catch {
      // Best-effort -- a stale/disconnecting room shouldn't block the UI.
    }
  }, []);

  useEffect(() => {
    if (!roomId) {
      setConnecting(false);
      return;
    }
    let cancelled = false;
    setSpeakingIds(new Set());
    (async () => {
      try {
        const result = await apiFetch<LiveRoomJoinResult>(`/live-room/${roomId}/join`, {
          method: "POST",
        });
        if (cancelled) return;
        roleRef.current = result.role;
        setRole(result.role);
        const connection = await connectToLiveRoom(
          result.url,
          result.token,
          canPublishRole(result.role),
        );
        if (cancelled) {
          await connection.disconnect();
          return;
        }
        connectionRef.current = connection;
        unsubscribeActiveSpeakersRef.current = connection.onActiveSpeakersChanged((next) => {
          // Skip the re-render when membership hasn't actually changed --
          // LiveKit keeps re-emitting this event on an interval for as long
          // as anyone is talking, not just on transitions.
          setSpeakingIds((prev) => {
            if (prev.size === next.size && [...prev].every((id) => next.has(id))) return prev;
            return next;
          });
        });
        setConnecting(false);
      } catch (e) {
        if (!cancelled) {
          setError(getErrorMessage(e, "Couldn't join this live room."));
          setConnecting(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [roomId]);

  useEffect(() => {
    if (!roomId || connecting) return;
    let cancelled = false;
    // Guards against an older, slower request's response landing after a
    // newer one's and clobbering it with stale roster/role data.
    let latestRequestId = 0;
    const poll = async () => {
      const requestId = ++latestRequestId;
      try {
        const list = await apiFetch<LiveRoomRosterEntry[]>(`/live-room/${roomId}/participants`);
        if (cancelled || requestId !== latestRequestId) return;
        setRoster(list);
        setError(null);
        const mine = list.find((p) => p.id === user?.id);
        if (mine) await applyRoleChange(mine.role);
      } catch (e) {
        if (cancelled || requestId !== latestRequestId) return;
        if (e instanceof ApiError && e.status === 404) {
          setEnded(true);
        } else {
          // Anything else (e.g. a 403 from losing community membership
          // mid-room, a transient 5xx) still needs to reach the user --
          // staying silent here would just freeze the roster with no
          // indication anything's wrong.
          setError(getErrorMessage(e, "Couldn't refresh the room."));
        }
      }
    };
    poll();
    const interval = setInterval(poll, ROSTER_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [roomId, connecting, user?.id, applyRoleChange]);

  useEffect(() => {
    return () => {
      unsubscribeActiveSpeakersRef.current?.();
      connectionRef.current?.disconnect();
      // Best-effort: if the user swipes/navigates away instead of pressing
      // Leave/End, still tell the backend so they don't linger in the roster.
      if (!leftRef.current && roomId) {
        apiFetch(`/live-room/${roomId}/leave`, { method: "POST" }).catch(() => {});
      }
    };
  }, [roomId]);

  const raiseHand = async () => {
    if (raisingHand || !roomId) return;
    setRaisingHand(true);
    try {
      await apiFetch(`/live-room/${roomId}/raise-hand`, { method: "POST" });
      setRoster((prev) =>
        prev.map((p) => (p.id === user?.id ? { ...p, raisedHand: true } : p)),
      );
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't raise your hand."));
    } finally {
      setRaisingHand(false);
    }
  };

  const setParticipantRole = async (targetUserId: string, action: "promote" | "demote") => {
    if (actionPendingId || !roomId) return;
    setActionPendingId(targetUserId);
    try {
      await apiFetch(`/live-room/${roomId}/participants/${targetUserId}/${action}`, {
        method: "POST",
      });
      setRoster((prev) =>
        prev.map((p) =>
          p.id === targetUserId
            ? { ...p, role: action === "promote" ? "SPEAKER" : "LISTENER", raisedHand: false }
            : p,
        ),
      );
    } catch (e) {
      setError(getErrorMessage(e, "Couldn't update that participant."));
    } finally {
      setActionPendingId(null);
    }
  };

  const exit = async (action: "leave" | "end") => {
    if (leavingOrEnding || !roomId) return;
    setLeavingOrEnding(true);
    try {
      await apiFetch(`/live-room/${roomId}/${action}`, { method: "POST" });
      leftRef.current = true;
      await connectionRef.current?.disconnect();
      connectionRef.current = null;
      goBack();
    } catch (e) {
      // Stay on screen and show the error instead of navigating away --
      // the unmount cleanup effect's own fallback /leave call would
      // otherwise silently downgrade a failed "End" into a no-op leave,
      // with the room never actually marked ended.
      setError(getErrorMessage(e, `Couldn't ${action === "end" ? "end" : "leave"} this live room.`));
    } finally {
      setLeavingOrEnding(false);
    }
  };

  const speakers = roster.filter((p) => canPublishRole(p.role));
  const listeners = roster.filter((p) => p.role === "LISTENER");
  const me = roster.find((p) => p.id === user?.id);
  const isHost = role === "HOST";
  const onExit = () => exit(isHost ? "end" : "leave");

  return (
    <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
      <ThemedView style={styles.flex}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <Pressable
            onPress={onExit}
            disabled={leavingOrEnding}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={isHost ? "End room" : "Leave room"}
          >
            <Ionicons name="close" size={24} color={mutedColor} />
          </Pressable>
          <ThemedText type="defaultSemiBold" style={styles.headerTitle}>
            Live room
          </ThemedText>
          <Pressable onPress={onExit} disabled={leavingOrEnding} hitSlop={8}>
            <ThemedText type="link" style={{ color: dangerColor, opacity: leavingOrEnding ? 0.6 : 1 }}>
              {isHost ? "End" : "Leave"}
            </ThemedText>
          </Pressable>
        </View>

        {connecting ? (
          <View style={[styles.flex, styles.center]}>
            <ActivityIndicator />
          </View>
        ) : ended ? (
          <View style={[styles.flex, styles.center]}>
            <ThemedText type="muted">This live room has ended.</ThemedText>
            <Pressable onPress={goBack} hitSlop={8}>
              <ThemedText type="link">Go back</ThemedText>
            </Pressable>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            {error ? (
              <ThemedText type="muted" style={{ color: dangerColor }}>
                {error}
              </ThemedText>
            ) : null}

            <ThemedText type="muted" style={styles.sectionHeading}>
              Speaking · {speakers.length}
            </ThemedText>
            <View style={styles.participantGrid}>
              {speakers.map((p) => (
                <View key={p.id} style={styles.participantCell}>
                  <View style={styles.avatarWrap}>
                    <SpeakingRing speaking={speakingIds.has(p.id)} color={tintColor} />
                    <Avatar size={AVATAR_SIZE} uri={p.avatarUrl} />
                  </View>
                  <ThemedText numberOfLines={1} style={styles.participantName}>
                    @{p.username ?? "unnamed"}
                  </ThemedText>
                  <ThemedText type="muted" style={styles.participantRole}>
                    {p.role === "HOST" ? "Host" : "Speaker"}
                    {speakingIds.has(p.id) ? " · speaking" : ""}
                  </ThemedText>
                  {isHost && p.role === "SPEAKER" ? (
                    <Pressable
                      onPress={() => setParticipantRole(p.id, "demote")}
                      disabled={actionPendingId === p.id}
                      hitSlop={8}
                    >
                      <ThemedText type="link" style={styles.smallLink}>
                        Move to listener
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>

            <ThemedText type="muted" style={styles.sectionHeading}>
              Listening · {listeners.length}
            </ThemedText>
            <View style={styles.listenerList}>
              {listeners.map((p) => (
                <View key={p.id} style={styles.listenerRow}>
                  <Avatar size={28} uri={p.avatarUrl} />
                  <ThemedText style={styles.listenerName} numberOfLines={1}>
                    @{p.username ?? "unnamed"}
                  </ThemedText>
                  {p.raisedHand ? <Ionicons name="hand-right" size={16} color={tintColor} /> : null}
                  {isHost && p.raisedHand ? (
                    <Pressable
                      onPress={() => setParticipantRole(p.id, "promote")}
                      disabled={actionPendingId === p.id}
                      hitSlop={8}
                    >
                      <ThemedText type="link" style={styles.smallLink}>
                        Promote
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>
          </ScrollView>
        )}

        {!connecting && !ended && role === "LISTENER" ? (
          <View style={[styles.footer, { borderTopColor: borderColor }]}>
            <Pressable
              onPress={raiseHand}
              disabled={raisingHand || me?.raisedHand}
              style={[
                styles.raiseHandButton,
                { backgroundColor: tintColor, opacity: raisingHand || me?.raisedHand ? 0.6 : 1 },
              ]}
            >
              <Ionicons name="hand-right-outline" size={18} color={onAccentColor} />
              <ThemedText style={{ color: onAccentColor }}>
                {me?.raisedHand ? "Hand raised" : "Raise hand"}
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </ThemedView>
    </SafeAreaView>
  );
};

export default LiveRoomScreen;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  placeholderText: {
    textAlign: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
  },
  body: {
    padding: 20,
    gap: 12,
  },
  sectionHeading: {
    textTransform: "uppercase",
    fontSize: 12,
    letterSpacing: 0.5,
    marginTop: 12,
  },
  participantGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  participantCell: {
    alignItems: "center",
    gap: 4,
    width: 84,
  },
  avatarWrap: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  speakingRing: {
    position: "absolute",
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderRadius: (AVATAR_SIZE + 12) / 2,
    borderWidth: 2.5,
  },
  participantName: {
    fontSize: 12,
  },
  participantRole: {
    fontSize: 11,
  },
  smallLink: {
    fontSize: 11,
  },
  listenerList: {
    gap: 10,
  },
  listenerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  listenerName: {
    flex: 1,
  },
  footer: {
    padding: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  raiseHandButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 10,
    paddingVertical: 12,
  },
});
