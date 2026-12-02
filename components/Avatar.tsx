import { StyleSheet, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
  size?: number;
};

export function Avatar({ size = 40 }: Props) {
  const borderColor = useThemeColor({}, "border");
  const mutedColor = useThemeColor({}, "textMuted");

  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, borderColor },
      ]}
    >
      <Ionicons name="person-outline" size={Math.round(size * 0.5)} color={mutedColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
});
