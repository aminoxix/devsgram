import { useColorScheme } from "react-native";

import { Colors } from "@/constants/Colors";

export type ThemeColors = (typeof Colors)["light"];

export function useThemeColors(): ThemeColors {
  return Colors[useColorScheme() === "dark" ? "dark" : "light"];
}
