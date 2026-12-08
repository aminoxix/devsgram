import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useThemeColor } from "@/hooks/useThemeColor";
import { apiFetch, getErrorMessage } from "@/lib/api";
import type { Community } from "@/types/community";

const CommunitiesScreen = () => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [error, setError] = useState<string | null>(null);
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  const textColor = useThemeColor({}, "text");
  const tintColor = useThemeColor({}, "tint");
  const dangerColor = useThemeColor({}, "danger");

  // Guards against an older request's response landing after a newer one.
  const requestIdRef = useRef(0);

  const load = useCallback(async (q: string) => {
    const requestId = ++requestIdRef.current;
    try {
      const path = q.trim() ? `/community?q=${encodeURIComponent(q.trim())}` : "/community";
      const data = await apiFetch<Community[]>(path);
      if (requestIdRef.current !== requestId) return;
      setCommunities(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      if (requestIdRef.current !== requestId) return;
      setError(getErrorMessage(e, "Couldn't load communities."));
    }
  }, []);

  // Re-runs both on focus (e.g. coming back after creating/joining one)
  // and whenever the debounced search query changes -- useFocusEffect
  // re-fires its effect whenever this callback's identity changes, which
  // happens on either trigger, so one hook covers both without a second,
  // redundant fetch on mount.
  useFocusEffect(
    useCallback(() => {
      load(debouncedQuery);
    }, [load, debouncedQuery]),
  );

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
          <ThemedText type="defaultSemiBold">Communities</ThemedText>
          <Pressable
            onPress={() => router.push("/communities/new")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Create community"
          >
            <Ionicons name="add-circle-outline" size={24} color={tintColor} />
          </Pressable>
        </View>

        <View style={styles.searchBar}>
          <View style={[styles.inputRow, { borderColor }]}>
            <Ionicons name="search-outline" size={18} color={mutedColor} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search communities"
              placeholderTextColor={mutedColor}
              autoCapitalize="none"
              style={[styles.input, { color: textColor }]}
            />
          </View>
        </View>

        {error ? (
          <ThemedText type="muted" style={[styles.message, { color: dangerColor }]}>
            {error}
          </ThemedText>
        ) : null}

        <FlatList
          data={communities}
          keyExtractor={(item) => item.id}
          style={styles.flex}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: "/communities/[communityId]", params: { communityId: item.id } })}
              style={[styles.row, { borderBottomColor: borderColor }]}
            >
              <View style={styles.rowText}>
                <View style={styles.nameRow}>
                  <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
                  {item.visibility === "PRIVATE" ? (
                    <Ionicons name="lock-closed-outline" size={13} color={mutedColor} />
                  ) : null}
                </View>
                {item.description ? (
                  <ThemedText type="muted" numberOfLines={2}>
                    {item.description}
                  </ThemedText>
                ) : null}
              </View>
              <ThemedText type="muted" style={styles.memberCount}>
                {item._count.memberships} member{item._count.memberships === 1 ? "" : "s"}
              </ThemedText>
            </Pressable>
          )}
          ListEmptyComponent={
            error ? undefined : (
              <ThemedText type="muted" style={styles.message}>
                {query.trim() ? `No communities found for "${query}".` : "No communities yet — start one."}
              </ThemedText>
            )
          }
        />
      </ThemedView>
    </SafeAreaView>
  );
};

export default CommunitiesScreen;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
  message: {
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  memberCount: {
    fontSize: 12,
  },
});
