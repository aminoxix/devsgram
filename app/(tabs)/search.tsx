import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Avatar } from "@/components/Avatar";
import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { VerificationBadge } from "@/components/VerificationBadge";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePublishedPosts } from "@/hooks/usePublishedPosts";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch } from "@/lib/api";
import { addRecentSearch, clearRecentSearches, getRecentSearches } from "@/lib/searchHistory";
import type { Post } from "@/types/post";
import type { PublicUser } from "@/types/user";

type SearchResults = { users: PublicUser[]; posts: Post[] };

// On web, tapping a history row fires the TextInput's blur before the
// row's own press event resolves (standard DOM mousedown-before-click
// ordering) -- without a delay, blur's state flip unmounts the history
// list before the tap can be processed, silently dropping it. This is the
// same delayed-blur technique most web combobox/autocomplete
// implementations use for exactly this race; 150ms is comfortably longer
// than a single blur-then-click pair takes to resolve.
const BLUR_HIDE_DELAY_MS = 150;

const Search = () => {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState<SearchResults>({ users: [], posts: [] });
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const { posts: discoverPosts, error: discoverError } = usePublishedPosts();
  const debouncedQuery = useDebouncedValue(query, 300);
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");
  const dangerColor = useThemeColor({}, "danger");
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Shows "Searching…" the instant the user types, not just once the
  // debounce settles; the effect below clears it once that search resolves.
  useEffect(() => {
    setLoading(query.trim().length > 0);
  }, [query]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults({ users: [], posts: [] });
      setLoading(false);
      return;
    }
    let cancelled = false;
    apiFetch<SearchResults>(`/search?q=${encodeURIComponent(trimmed)}`)
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch(() => {
        if (!cancelled) setResults({ users: [], posts: [] });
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
  // (The Discover feed's own refresh-on-focus is handled by usePublishedPosts.)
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
  const hasResults = results.users.length > 0 || results.posts.length > 0;
  const showHistory = focused && !hasQuery;

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader title="Search" subtitle="Find devs, posts, and languages" />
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
            data={discoverPosts}
            keyExtractor={(post) => post.id}
            renderItem={({ item }) => <PostCard data={item} />}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <ThemedText type="muted" style={styles.sectionHeading}>
                Discover
              </ThemedText>
            }
            ListEmptyComponent={
              <ThemedText
                type="muted"
                style={[styles.empty, discoverError ? { color: dangerColor } : undefined]}
              >
                {discoverError ?? "Nothing to discover yet."}
              </ThemedText>
            }
          />
        ) : loading ? (
          <ThemedText type="muted" style={styles.empty}>
            Searching…
          </ThemedText>
        ) : !hasResults ? (
          <ThemedText type="muted" style={styles.empty}>
            No results for &quot;{query}&quot;.
          </ThemedText>
        ) : (
          <FlatList
            data={results.posts}
            keyExtractor={(post) => post.id}
            renderItem={({ item }) => <PostCard data={item} />}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              results.users.length > 0 ? (
                <View style={styles.usersSection}>
                  {results.users.map((user) => (
                    <View key={user.id} style={[styles.userRow, { borderColor }]}>
                      <Avatar size={36} />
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
                    </View>
                  ))}
                </View>
              ) : undefined
            }
          />
        )}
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
