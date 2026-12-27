import { useEffect, type PropsWithChildren } from "react";
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { ThemedView } from "@/components/ThemedView";
import { useThemeColors } from "@/hooks/useThemeColors";

// Placeholders shaped like the content they stand in for, shown only on a
// screen's first load. One pulse drives a whole group, so a screenful of
// blocks costs a single animation.

function SkeletonGroup({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (reducedMotion) return;
    opacity.set(
      withRepeat(withTiming(0.45, { duration: 850, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
  }, [reducedMotion, opacity]);

  return (
    <Animated.View
      style={[style, pulseStyle]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      {children}
    </Animated.View>
  );
}

type BoneProps = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

function Bone({ width = "100%", height = 12, radius = 6, style }: BoneProps) {
  const { border } = useThemeColors();
  return <View style={[{ width, height, borderRadius: radius, backgroundColor: border }, style]} />;
}

function Circle({ size }: { size: number }) {
  return <Bone width={size} height={size} radius={size / 2} />;
}

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

// Laid out like a short function body, which is what most commits are.
const CODE_LINES: { width: DimensionValue; indent: number }[] = [
  { width: "58%", indent: 0 },
  { width: "70%", indent: 16 },
  { width: "46%", indent: 32 },
  { width: "34%", indent: 16 },
];

export function CommitListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonGroup>
      {range(count).map((i) => (
        <ThemedView key={i} variant="surface" style={styles.card}>
          <View style={styles.row}>
            <Circle size={24} />
            <Bone width={110} />
          </View>
          <Bone width="75%" height={16} />
          <View style={styles.code}>
            {CODE_LINES.map(({ width, indent }) => (
              <Bone key={width as string} width={width} height={10} style={{ marginLeft: indent }} />
            ))}
          </View>
          <View style={styles.row}>
            <Bone width={56} height={20} radius={10} />
            <Bone width={72} height={20} radius={10} />
          </View>
        </ThemedView>
      ))}
    </SkeletonGroup>
  );
}

export function GridSkeleton({ size, columns, gap }: { size: number; columns: number; gap: number }) {
  return (
    <SkeletonGroup style={{ gap }}>
      {range(5).map((row) => (
        <View key={row} style={[styles.gridRow, { gap }]}>
          {range(columns).map((column) => (
            <Bone key={column} width={size} height={size} radius={0} />
          ))}
        </View>
      ))}
    </SkeletonGroup>
  );
}

export function RowListSkeleton({ count = 7, avatarSize = 44 }: { count?: number; avatarSize?: number }) {
  return (
    <SkeletonGroup>
      {range(count).map((i) => (
        <View key={i} style={styles.listRow}>
          <Circle size={avatarSize} />
          <View style={styles.lines}>
            <Bone width="45%" />
            <Bone width="75%" height={10} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
}

export function ChallengeSkeleton() {
  const { border } = useThemeColors();
  return (
    <SkeletonGroup style={[styles.challenge, { borderColor: border }]}>
      <View style={styles.spread}>
        <Bone width={60} height={20} radius={10} />
        <Bone width={52} />
      </View>
      <Bone width="65%" height={16} />
      <Bone height={10} />
      <Bone width="80%" height={10} />
      <Bone height={100} radius={10} />
    </SkeletonGroup>
  );
}

export function ProfileSkeleton() {
  return (
    <>
      <SkeletonGroup style={styles.profile}>
        <View style={styles.profileIdentity}>
          <Circle size={56} />
          <View style={styles.lines}>
            <Bone width="45%" height={14} />
            <Bone width="70%" height={10} />
          </View>
        </View>
        <Bone height={40} radius={8} />
      </SkeletonGroup>
      <CommitListSkeleton count={2} />
    </>
  );
}

export function LoopSkeleton() {
  return (
    <SkeletonGroup style={styles.loop}>
      <View style={styles.row}>
        <Circle size={36} />
        <Bone width={120} />
      </View>
      <Bone width="70%" />
      <Bone width="45%" />
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  // Same box as CommitCard's, so nothing jumps when the commits arrive.
  card: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    gap: 12,
  },
  code: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  spread: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  gridRow: {
    flexDirection: "row",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  lines: {
    flex: 1,
    gap: 8,
  },
  challenge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  profile: {
    padding: 20,
    gap: 16,
  },
  profileIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  loop: {
    flex: 1,
    justifyContent: "flex-end",
    gap: 12,
    padding: 20,
    paddingBottom: 40,
  },
});
