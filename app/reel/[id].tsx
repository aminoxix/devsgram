import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import ReelCard from "@/components/ReelCard";
import { ThemedText } from "@/components/ThemedText";
import { ApiError, apiFetch, getErrorMessage } from "@/lib/api";
import type { Reel } from "@/types/reel";
import { useGoBack } from "@/hooks/useGoBack";

// Standalone single-reel view -- reached by tapping a reel tile in the
// Discover grid (ExploreTile), which used to route straight to the
// author's profile instead. Reuses ReelCard full-screen, same as the main
// Reels tab feed, just for a single item (always isActive -- there's only
// one video to play here).
export default function ReelDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goBack = useGoBack("/reels");

  const [reel, setReel] = useState<Reel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [height, setHeight] = useState(0);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await apiFetch<Reel>(`/reel/${id}`);
      setReel(data);
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setError("Reel not found.");
      } else {
        setError(getErrorMessage(e, "Couldn't load this reel."));
      }
    } finally {
      setLoaded(true);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.flex} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {!loaded || height === 0 ? (
          <ActivityIndicator style={styles.empty} color="#fff" />
        ) : error ? (
          <ThemedText type="muted" style={[styles.empty, styles.errorText]}>
            {error}
          </ThemedText>
        ) : reel ? (
          <ReelCard data={reel} isActive height={height} />
        ) : null}

        <Pressable
          onPress={goBack}
          style={styles.backButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={26} color="#fff" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  flex: {
    flex: 1,
  },
  backButton: {
    position: "absolute",
    top: 16,
    left: 16,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
  },
  errorText: {
    color: "#fff",
  },
});
