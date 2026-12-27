import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
  size?: number;
  uri?: string | null;
};

export function Avatar({ size = 40, uri }: Props) {
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");
  // A failed load (bad/expired URL, offline) falls back to the placeholder
  // icon rather than React Native's own broken-image glyph. Lists (CommitCard,
  // search results, ...) reuse this component instance across items, so
  // `failed` has to reset when `uri` itself changes -- otherwise one
  // author's broken avatar would permanently hide every later author's
  // good one rendered in the same recycled slot.
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);

  const showImage = !!uri && !failed;

  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, borderColor },
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Ionicons name="person-outline" size={Math.round(size * 0.5)} color={mutedColor} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
