import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ChallengeSkeleton, RowListSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useAuth } from "@/contexts/AuthContext";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import { Fonts } from "@/constants/Typography";
import type { LeaderboardEntry, TodayChallenge } from "@/types/challenge";
import { Layout } from "@/constants/Layout";
import { Limits } from "@/constants/limits";

const DIFFICULTY_LABEL: Record<TodayChallenge["difficulty"], string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

// The backend answers 404 when no challenge has been scheduled for today --
// an expected empty state, not a failure worth showing in red.
function isNoChallenge(result: PromiseSettledResult<unknown>): boolean {
  return result.status === "rejected" && result.reason instanceof ApiError && result.reason.status === 404;
}

const Today = () => {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [challenge, setChallenge] = useState<TodayChallenge | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const tintColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");

  // Guards against an older request's response landing after a newer one.
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    // Settled (not all) so a failure on one endpoint doesn't discard the
    // other's successful data -- e.g. a missing today's-challenge row
    // shouldn't blank out an already-fetched leaderboard.
    const [todayResult, leaderboardResult] = await Promise.allSettled([
      apiFetch<TodayChallenge>("/challenge/today"),
      apiFetch<LeaderboardEntry[]>("/leaderboard"),
    ]);
    if (requestIdRef.current !== requestId) return;
    if (todayResult.status === "fulfilled") {
      setChallenge(todayResult.value);
    } else if (isNoChallenge(todayResult)) {
      setChallenge(null);
    }
    if (leaderboardResult.status === "fulfilled") {
      setLeaderboard(leaderboardResult.value);
    }
    const failure = [todayResult, leaderboardResult].find((r) => r.status === "rejected" && !isNoChallenge(r));
    setLoadError(
      failure && failure.status === "rejected"
        ? getErrorMessage(failure.reason, "Couldn't load today's challenge.")
        : null,
    );
    setLoaded(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const submit = async () => {
    if (!challenge || submitting || challenge.submitted || !code.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await apiFetch(`/challenge/${challenge.id}/submit`, {
        method: "POST",
        body: { code },
      });
      setCode("");
    } catch (e) {
      setSubmitError(getErrorMessage(e, "Couldn't submit your solution."));
    } finally {
      // Resync either way: on success this picks up the server's
      // authoritative submitted/streak/xp state; on failure (e.g. a 409
      // from a race with another device) it corrects a UI that would
      // otherwise keep showing an open, submittable challenge indefinitely.
      await Promise.all([load(), refreshUser()]);
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader
          title="Today"
          subtitle="Daily challenge, streak, and leaderboard"
          right={
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={18} color={tintColor} />
              <ThemedText type="mono" style={styles.streakValue}>
                {challenge?.currentStreak ?? user.currentStreak}
              </ThemedText>
            </View>
          }
        />

        {loadError ? (
          <ThemedText type="muted" style={[styles.error, { color: dangerColor }]}>
            {loadError}
          </ThemedText>
        ) : null}

        <FlatList
          data={leaderboard}
          keyExtractor={(entry) => entry.id}
          style={styles.flex}
          contentContainerStyle={[styles.listContent, Layout.readableColumn]}
          renderItem={({ item, index }) => (
            <Pressable
              disabled={!item.username}
              onPress={() => router.push(`/profile/${item.username}`)}
              accessibilityRole="link"
              accessibilityLabel={`Rank ${index + 1}, @${item.username ?? "unnamed"}, ${item.xp} XP`}
              style={[
                styles.leaderboardRow,
                { borderBottomColor: borderColor },
                item.id === user.id && { backgroundColor: borderColor },
              ]}
            >
              <ThemedText type="mono" style={styles.rank}>
                {index + 1}
              </ThemedText>
              <Avatar size={32} uri={item.avatarUrl} />
              <View style={styles.leaderboardInfo}>
                <ThemedText type="defaultSemiBold">@{item.username ?? "unnamed"}</ThemedText>
                <View style={styles.leaderboardMeta}>
                  <Ionicons name="flame-outline" size={13} color={mutedColor} />
                  <ThemedText type="muted" style={styles.leaderboardMetaText}>
                    {item.currentStreak}
                  </ThemedText>
                  <ThemedText type="muted" style={styles.leaderboardMetaText}>
                    · longest {item.longestStreak}
                  </ThemedText>
                </View>
              </View>
              <ThemedText type="mono">{item.xp} XP</ThemedText>
            </Pressable>
          )}
          ListHeaderComponent={
            <View style={styles.body}>
              {!loaded ? (
                <ChallengeSkeleton />
              ) : challenge ? (
                <View style={[styles.card, { borderColor }]}>
                  <View style={styles.cardHeader}>
                    <View style={[styles.difficultyTag, { borderColor }]}>
                      <ThemedText type="mono" style={styles.difficultyTagText}>
                        {DIFFICULTY_LABEL[challenge.difficulty]}
                      </ThemedText>
                    </View>
                    <ThemedText type="muted" style={styles.xpReward}>
                      +{challenge.xpReward} XP
                    </ThemedText>
                  </View>
                  <ThemedText type="defaultSemiBold">{challenge.title}</ThemedText>
                  <ThemedText type="muted">{challenge.prompt}</ThemedText>

                  {challenge.submitted ? (
                    <View style={styles.submittedRow}>
                      <Ionicons name="checkmark-circle" size={18} color={tintColor} />
                      <ThemedText type="muted">
                        Submitted for today — see you tomorrow.
                      </ThemedText>
                    </View>
                  ) : (
                    <>
                      <TextInput
                        value={code}
                        onChangeText={setCode}
                        maxLength={Limits.challengeCode}
                        placeholder="Paste or write your solution..."
                        placeholderTextColor={mutedColor}
                        multiline
                        autoCapitalize="none"
                        autoCorrect={false}
                        spellCheck={false}
                        accessibilityLabel="Your solution"
                        style={[styles.codeInput, { borderColor, color: textColor }]}
                      />
                      {submitError ? (
                        <ThemedText type="muted" style={{ color: dangerColor }}>
                          {submitError}
                        </ThemedText>
                      ) : null}
                      <Button label="Submit" onPress={submit} disabled={!code.trim()} loading={submitting} />
                    </>
                  )}
                </View>
              ) : !loadError ? (
                <View style={[styles.card, styles.emptyCard, { borderColor }]}>
                  <Ionicons name="calendar-clear-outline" size={22} color={mutedColor} />
                  <ThemedText type="muted" style={styles.emptyText}>
                    No challenge for today yet. Check back soon.
                  </ThemedText>
                </View>
              ) : null}

              {leaderboard.length > 0 ? (
                <ThemedText type="muted" style={styles.leaderboardHeading}>
                  Leaderboard
                </ThemedText>
              ) : null}
            </View>
          }
          ListEmptyComponent={loaded ? undefined : <RowListSkeleton count={4} avatarSize={32} />}
        />
      </ThemedView>
    </SafeAreaView>
  );
};

export default Today;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  error: {
    textAlign: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  streakValue: {
    fontSize: 15,
  },
  listContent: {
    paddingBottom: 24,
  },
  body: {
    padding: 20,
    gap: 16,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  difficultyTag: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  difficultyTagText: {
    fontSize: 11,
  },
  xpReward: {
    fontSize: 13,
  },
  codeInput: {
    minHeight: 100,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    fontFamily: Fonts.mono,
    textAlignVertical: "top",
  },
  emptyCard: {
    alignItems: "center",
  },
  emptyText: {
    textAlign: "center",
  },
  submittedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  leaderboardHeading: {
    textTransform: "uppercase",
    fontSize: 12,
    letterSpacing: 0.5,
  },
  leaderboardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rank: {
    width: 20,
    textAlign: "center",
  },
  leaderboardInfo: {
    flex: 1,
    gap: 2,
  },
  leaderboardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  leaderboardMetaText: {
    fontSize: 12,
  },
});
