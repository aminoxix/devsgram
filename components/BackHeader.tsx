import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { Href } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/ThemedText";
import { useGoBack } from "@/hooks/useGoBack";
import { useThemeColors } from "@/hooks/useThemeColors";

type Props = {
  title?: string;
  subtitle?: string;
  /** Trailing accessory, e.g. an action button. */
  right?: ReactNode;
  /** Where to go when there is no history to pop, e.g. a page opened from a link. */
  fallbackHref?: Href;
  bordered?: boolean;
};

const ICON_SIZE = 24;

export function BackHeader({ title, subtitle, right, fallbackHref = "/", bordered = true }: Props) {
  const colors = useThemeColors();
  const goBack = useGoBack(fallbackHref);

  return (
    <View
      style={[
        styles.header,
        bordered && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
      ]}
    >
      <Pressable onPress={goBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back">
        <Ionicons name="chevron-back" size={ICON_SIZE} color={colors.textMuted} />
      </Pressable>
      <View style={styles.titles}>
        <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.centered}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="muted" numberOfLines={1} style={styles.centered}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      <View style={styles.trailing}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  titles: {
    flex: 1,
  },
  centered: {
    textAlign: "center",
  },
  trailing: {
    minWidth: ICON_SIZE,
    alignItems: "flex-end",
  },
});
