import { useEffect, useState } from "react";
import { FlatList, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import PostCard from "@/components/PostCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch } from "@/lib/api";
import type { Post } from "@/types/post";
import type { PublicUser } from "@/types/user";

type SearchResults = { users: PublicUser[]; posts: Post[] };

const Search = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>({ users: [], posts: [] });
  const [loading, setLoading] = useState(false);
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ users: [], posts: [] });
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timeout = setTimeout(() => {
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
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [query]);

  const hasQuery = query.trim().length > 0;
  const hasResults = results.users.length > 0 || results.posts.length > 0;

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
              placeholder="Search by username, tag, or language"
              placeholderTextColor={mutedColor}
              autoCapitalize="none"
              style={[styles.input, { color: textColor }]}
            />
          </View>
        </View>

        {!hasQuery ? (
          <ThemedText type="muted" style={styles.empty}>
            Try a username, a tag like rust, or a language like TypeScript.
          </ThemedText>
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
                      <View style={[styles.userAvatar, { borderColor }]}>
                        <Ionicons name="person-outline" size={18} color={mutedColor} />
                      </View>
                      <View style={styles.userInfo}>
                        <ThemedText type="defaultSemiBold">@{user.username}</ThemedText>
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
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
});
