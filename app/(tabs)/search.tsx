import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import { DiscoverAdTile } from "@/components/ads/AdViews";
import { ExploreTile } from "@/components/ExploreTile";
import CommitCard from "@/components/CommitCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { GridSkeleton, RowListSkeleton } from "@/components/Skeleton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { VerificationBadge } from "@/components/VerificationBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useExplore } from "@/hooks/useExplore";
import { orderedStoryGroups, useStories } from "@/hooks/useStories";
import { useThemeColor } from "@/hooks/useThemeColor";
import { adRowKey, useInterleavedAds } from "@/lib/ads";
import { apiFetch } from "@/lib/api";
import { addRecentSearch, clearRecentSearches, getRecentSearches } from "@/lib/searchHistory";
import type { Commit } from "@/types/commit";
import type { Loop } from "@/types/loop";
import type { PublicUser } from "@/types/user";

type SearchResults = { users: PublicUser[]; commits: Commit[]; loops: Loop[] };

const GRID_COLUMNS = 3;
const GRID_GAP = 2;

// On web, tapping a history row fires the TextInput's blur before the
// row's own press event resolves (standard DOM mousedown-before-click
// ordering) -- without a delay, blur's state flip unmounts the history
// list before the tap can be processed, silently dropping it. This is the
// same delayed-blur technique most web combobox/autocomplete
// implementations use for exactly this race; 150ms is comfortably longer
// than a single blur-then-click pair takes to resolve.
const BLUR_HIDE_DELAY_MS = 150;

const Search = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState<SearchResults>({ users: [], commits: [], loops: [] });
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const { items: exploreItems, error: exploreError, loaded: exploreLoaded } = useExplore();
  const exploreRows = useInterleavedAds("discover", exploreItems);
  const { groups: followingStoryGroups } = useStories(true);
  const debouncedQuery = useDebouncedValue(query, 300);
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const accentColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tileSize = (width - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;
  // The Explore grid itself runs edge-to-edge, but the loops row inside
  // search-query results sits inside the same 20px-padded section as the
  // users list above it, so its tiles need a narrower size or they'd
  // overflow the screen.
  const resultsTileSize = (width - 40 - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;
  const otherFollowingGroups = user
    ? orderedStoryGroups(followingStoryGroups, user.id).filter((g) => g.Author.id !== user.id)
    : [];

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
    };
  }, []);

  const handleFocus = () => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    setFocused(true);
  };

  const handleBlur = () => {
    blurTimeoutRef.current = setTimeout(() => setFocused(false), BLUR_HIDE_DELAY_MS);
  };

  // Shows the placeholder rows the instant the user types, not just once the
  // debounce settles; the effect below clears it once that search resolves.
  useEffect(() => {
    setLoading(query.trim().length > 0);
  }, [query]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults({ users: [], commits: [], loops: [] });
      setLoading(false);
      return;
    }
    let cancelled = false;
    apiFetch<SearchResults>(`/search?q=${encodeURIComponent(trimmed)}`)
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch(() => {
        if (!cancelled) setResults({ users: [], commits: [], loops: [] });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  // Recent-search history only matters before/between searches, so it
  // refreshes whenever the tab regains focus rather than on every keystroke.
  // (The Discover grid and following row's own refresh-on-focus is handled
  // by useExplore/useStories.)
  useFocusEffect(
    useCallback(() => {
      getRecentSearches().then(setRecentSearches);
    }, []),
  );

  const commitSearch = async (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    const next = await addRecentSearch(trimmed);
    setRecentSearches(next);
  };

  const selectRecentSearch = (term: string) => {
    // Only query needs to change -- showHistory is `focused && !hasQuery`,
    // so a non-empty query hides history regardless of what `focused` is.
    // (handleBlur's delay is what actually keeps this row mounted long
    // enough for this press handler to run in the first place.)
    setQuery(term);
  };

  const clearHistory = async () => {
    await clearRecentSearches();
    setRecentSearches([]);
  };

  const hasQuery = query.trim().length > 0;
  const hasResults = results.users.length > 0 || results.commits.length > 0 || results.loops.length > 0;
  const showHistory = focused && !hasQuery;

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        {/* Dismiss on any tap that isn't claimed by a child touchable (the
            input itself, a row, a tile) -- "tap outside to close the
            keyboard" the way every other text field in this app's design
            language should behave. */}
        <Pressable style={styles.flex} onPress={Keyboard.dismiss}>
        <ScreenHeader title="Search" subtitle="Find devs, commits, and languages" />
        <View style={styles.searchBar}>
          <View style={[styles.inputRow, { borderColor }]}>
            <Ionicons name="search-outline" size={18} color={mutedColor} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onSubmitEditing={() => commitSearch(query)}
              placeholder="Search by username, tag, or language"
              placeholderTextColor={mutedColor}
              autoCapitalize="none"
              returnKeyType="search"
              style={[styles.input, { color: textColor }]}
            />
          </View>
        </View>

        {showHistory ? (
          <View style={styles.historySection}>
            <View style={styles.historyHeader}>
              <ThemedText type="muted" style={styles.historyHeading}>
                Recent
              </ThemedText>
              {recentSearches.length > 0 ? (
                <Pressable onPress={clearHistory} hitSlop={8}>
                  <ThemedText type="link">Clear</ThemedText>
                </Pressable>
              ) : null}
            </View>
            {recentSearches.length === 0 ? (
              <ThemedText type="muted" style={styles.empty}>
                No recent searches. Try a username, a tag like rust, or a
                language like TypeScript.
              </ThemedText>
            ) : (
              <FlatList
                data={recentSearches}
                keyExtractor={(term) => term}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => selectRecentSearch(item)}
                    style={[styles.historyRow, { borderBottomColor: borderColor }]}
                  >
                    <Ionicons name="time-outline" size={16} color={mutedColor} />
                    <ThemedText style={styles.historyText}>{item}</ThemedText>
                  </Pressable>
                )}
              />
            )}
          </View>
        ) : !hasQuery ? (
          <FlatList
            data={exploreRows}
            numColumns={GRID_COLUMNS}
            keyExtractor={(row) =>
              row.type === "ad" ? adRowKey("discover", row.slot) : `${row.item.kind}-${row.item.id}`
            }
            renderItem={({ item: row }) =>
              row.type === "ad" ? (
                <DiscoverAdTile ad={row.ad} size={tileSize} />
              ) : (
                <ExploreTile item={row.item} size={tileSize} />
              )
            }
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <>
                <ThemedText type="muted" style={styles.sectionHeading}>
                  Discover
                </ThemedText>
                {otherFollowingGroups.length > 0 ? (
                  <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={otherFollowingGroups}
                    keyExtractor={(g) => g.Author.id}
                    style={styles.followingRow}
                    contentContainerStyle={styles.followingRowContent}
                    renderItem={({ item: group }) => (
                      <Pressable
                        style={styles.followingItem}
                        onPress={() =>
                          router.push({ pathname: "/stories/[authorId]", params: { authorId: group.Author.id } })
                        }
                      >
                        <View
                          style={[
                            styles.followingRing,
                            { borderColor: group.viewedByMe ? borderColor : accentColor },
                          ]}
                        >
                          <Avatar size={52} uri={group.Author.avatarUrl} />
                        </View>
                        <ThemedText type="muted" style={styles.followingLabel} numberOfLines={1}>
                          @{group.Author.username ?? "unknown"}
                        </ThemedText>
                      </Pressable>
                    )}
                  />
                ) : null}
              </>
            }
            ListEmptyComponent={
              exploreLoaded ? (
                <ThemedText
                  type="muted"
                  style={[styles.empty, exploreError ? { color: dangerColor } : undefined]}
                >
                  {exploreError ?? "Nothing to discover yet."}
                </ThemedText>
              ) : (
                <GridSkeleton size={tileSize} columns={GRID_COLUMNS} gap={GRID_GAP} />
              )
            }
          />
        ) : loading ? (
          <RowListSkeleton avatarSize={36} />
        ) : !hasResults ? (
          <ThemedText type="muted" style={styles.empty}>
            No results for &quot;{query}&quot;.
          </ThemedText>
        ) : (
          <FlatList
            data={results.commits}
            keyExtractor={(commit) => commit.id}
            renderItem={({ item }) => <CommitCard data={item} />}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <>
                {results.users.length > 0 ? (
                  <View style={styles.usersSection}>
                    {results.users.map((user) => (
                      <Pressable
                        key={user.id}
                        disabled={!user.username}
                        onPress={() => router.push(`/profile/${user.username}`)}
                        style={[styles.userRow, { borderColor }]}
                      >
                        <Avatar size={36} uri={user.avatarUrl} />
                        <View style={styles.userInfo}>
                          <View style={styles.usernameRow}>
                            <ThemedText type="defaultSemiBold">@{user.username}</ThemedText>
                            <VerificationBadge tier={user.verificationTier} />
                          </View>
                          {user.bio ? (
                            <ThemedText type="muted" numberOfLines={1}>
                              {user.bio}
                            </ThemedText>
                          ) : null}
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                {results.loops.length > 0 ? (
                  <View style={styles.loopsResultsSection}>
                    <ThemedText type="muted" style={styles.sectionHeading}>
                      Loops
                    </ThemedText>
                    <View style={styles.loopsResultsGrid}>
                      {results.loops.map((loop) => (
                        <ExploreTile key={loop.id} item={{ kind: "loop", ...loop }} size={resultsTileSize} />
                      ))}
                    </View>
                  </View>
                ) : null}
              </>
            }
          />
        )}
        </Pressable>
      </ThemedView>
    </SafeAreaView>
  );
};

export default Search;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  searchBar: {
    padding: 20,
    paddingBottom: 12,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  empty: {
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 24,
  },
  sectionHeading: {
    textTransform: "uppercase",
    fontSize: 12,
    letterSpacing: 0.5,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  followingRow: {
    marginBottom: 16,
  },
  followingRowContent: {
    paddingHorizontal: 20,
    gap: 14,
  },
  followingItem: {
    alignItems: "center",
    width: 64,
  },
  followingRing: {
    borderWidth: 2,
    borderRadius: 30,
    padding: 2,
  },
  followingLabel: {
    marginTop: 4,
    fontSize: 11,
  },
  loopsResultsSection: {
    marginBottom: 12,
  },
  loopsResultsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_GAP,
    paddingHorizontal: 20,
  },
  usersSection: {
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 12,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: 12,
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  usernameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  historySection: {
    flex: 1,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  historyHeading: {
    textTransform: "uppercase",
    fontSize: 12,
    letterSpacing: 0.5,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  historyText: {
    fontSize: 15,
  },
});
