import { useState, type ComponentProps } from "react";
import { Platform, StyleSheet, TextInput } from "react-native";

import { Fonts } from "@/constants/Typography";
import { useThemeColors } from "@/hooks/useThemeColors";

export function TextField({ style, onFocus, onBlur, ...rest }: ComponentProps<typeof TextInput>) {
  const colors = useThemeColors();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        styles.input,
        { borderColor: focused ? colors.tint : colors.border, color: colors.text },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    height: 46,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: Fonts.sans,
    // The focused border replaces the browser's own focus ring on web.
    ...(Platform.OS === "web" ? { outlineWidth: 0 } : null),
  },
});
