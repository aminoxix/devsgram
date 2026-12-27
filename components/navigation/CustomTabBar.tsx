import { useMemo } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { EdgeInsets } from "react-native-safe-area-context";

import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";

type Theme = (typeof Colors)["light"];

type TabBarProps = {
  state: { routes: { key: string; name: string }[]; index: number };
  descriptors: Record<string, { options: { title?: string } }>;
  emitter: {
    // expo-router's real emitter.emit is a generic function over its event
    // map whose return type doesn't collapse cleanly when called with a
    // union of event names; `any` avoids fighting that instead of modeling
    // the whole (unexported) type precisely. We only read `.defaultPrevented`.
    emit: (event: {
      type: "tabPress" | "tabLongPress";
      target?: string;
      canPreventDefault?: boolean;
    }) => any;
  };
  navigateToTab: (routeKey: string) => void;
  insets: EdgeInsets;
};

/** Published so _layout.tsx can tell the framework our real height via tabBarStyle. */
export const TAB_BAR_HEIGHT = 58;
const NOTCH_WIDTH = 84;
const NOTCH_DEPTH = 30;
const NOTCH_CURVE_LEAD_IN = 18;
const NOTCH_CURVE_LEAD_OUT = 26;
const FAB_SIZE = 56;
const FAB_OVERLAP = 4;

const ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
  index: { active: "home", inactive: "home-outline" },
  search: { active: "search", inactive: "search-outline" },
  loops: { active: "film", inactive: "film-outline" },
  chat: { active: "chatbubbles", inactive: "chatbubbles-outline" },
  today: { active: "flame", inactive: "flame-outline" },
  profile: { active: "person", inactive: "person-outline" },
};

function AnimatedTabButton({
  routeName,
  label,
  focused,
  color,
  onPress,
  onLongPress,
}: {
  routeName: string;
  label: string;
  focused: boolean;
  color: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const scale = useSharedValue(1);
  const icon = ICONS[routeName];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        scale.value = withSpring(0.85, { damping: 15, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 220 });
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.tabButton}
    >
      {({ hovered }) => (
        <>
          <Animated.View
            style={[
              styles.tabIconWrapper,
              animatedStyle,
              hovered ? { backgroundColor: `${color}1A` } : undefined,
            ]}
          >
            <Ionicons name={focused ? icon.active : icon.inactive} size={24} color={color} />
          </Animated.View>
          <View style={[styles.activeDot, { backgroundColor: focused ? color : "transparent" }]} />
        </>
      )}
    </Pressable>
  );
}

function CommitFab({ theme, onPress }: { theme: Theme; onPress: () => void }) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.9, { damping: 15, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 10, stiffness: 200 });
      }}
      accessibilityRole="button"
      accessibilityLabel="Create commit"
      style={styles.fabTouchable}
    >
      <Animated.View
        style={[
          styles.fab,
          animatedStyle,
          {
            backgroundColor: theme.tint,
            borderColor: theme.background,
          },
        ]}
      >
        <Ionicons name="add" size={30} color={theme.onAccent} />
      </Animated.View>
    </Pressable>
  );
}

export function CustomTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const { width } = useWindowDimensions();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme === "dark" ? "dark" : "light"];

  const path = useMemo(() => {
    // Center the notch under wherever the FAB route actually sits among the
    // tabs, rather than assuming it's the dead-center slot -- true only
    // when the FAB has an equal number of tabs on each side (an odd total
    // route count). With an even count (e.g. 3 tabs + FAB + 2 tabs) the FAB
    // is slightly off true center, and the notch should follow it exactly.
    const fabIndex = state.routes.findIndex((route) => route.name === "new");
    const slotWidth = width / state.routes.length;
    const centerX = fabIndex >= 0 ? (fabIndex + 0.5) * slotWidth : width / 2;
    const half = NOTCH_WIDTH / 2;
    return `M0,0 L${centerX - half},0 C${centerX - half + NOTCH_CURVE_LEAD_IN},0 ${
      centerX - NOTCH_CURVE_LEAD_OUT
    },${NOTCH_DEPTH} ${centerX},${NOTCH_DEPTH} C${centerX + NOTCH_CURVE_LEAD_OUT},${NOTCH_DEPTH} ${
      centerX + half - NOTCH_CURVE_LEAD_IN
    },0 ${centerX + half},0 L${width},0 L${width},${TAB_BAR_HEIGHT} L0,${TAB_BAR_HEIGHT} Z`;
  }, [width, state.routes]);

  return (
    <View style={[styles.container, { height: TAB_BAR_HEIGHT + insets.bottom }]}>
      <Svg width={width} height={TAB_BAR_HEIGHT} style={StyleSheet.absoluteFill}>
        <Path d={path} fill={theme.background} stroke={theme.border} strokeWidth={1} />
      </Svg>

      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const color = focused ? theme.tabIconSelected : theme.tabIconDefault;
          const label = descriptors[route.key]?.options?.title ?? route.name;

          const onPress = () => {
            const event = emitter.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({ type: "tabLongPress", target: route.key });
          };

          if (route.name === "new") {
            return <CommitFab key={route.key} theme={theme} onPress={onPress} />;
          }

          return (
            <AnimatedTabButton
              key={route.key}
              routeName={route.name}
              label={label}
              focused={focused}
              color={color}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    height: TAB_BAR_HEIGHT,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  tabIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  fabTouchable: {
    flex: 1,
    alignItems: "center",
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -(FAB_SIZE - NOTCH_DEPTH) - FAB_OVERLAP,
    borderWidth: 4,
  },
});
