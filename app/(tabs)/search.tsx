import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ScreenHeader } from "@/components/ScreenHeader";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";

const Search = () => {
  const [query, setQuery] = useState("");
  const textColor = useThemeColor({}, "text");
  const mutedColor = useThemeColor({}, "textMuted");
  const borderColor = useThemeColor({}, "border");

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ThemedView style={styles.flex}>
        <ScreenHeader title="Search" subtitle="Find devs, posts, and languages" />
        <View style={styles.body}>
          <View style={[styles.inputRow, { borderColor }]}>
            <Ionicons name="search-outline" size={18} color={mutedColor} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by username, tag, or language"
              placeholderTextColor={mutedColor}
              style={[styles.input, { color: textColor }]}
            />
          </View>
          <ThemedText type="muted" style={styles.empty}>
            {query
              ? `No results yet for "${query}" — search is coming in a later phase.`
              : "Try a username, a tag like #rust, or a language like TypeScript."}
          </ThemedText>
        </View>
      </ThemedView>
    </SafeAreaView>
  );
};

export default Search;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  body: {
    padding: 20,
    gap: 16,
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
  },
});
