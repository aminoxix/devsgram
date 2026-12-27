import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { LogoAnimation } from "@/components/LogoAnimation";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";

// Same size and background as the native launch screen (the
// expo-splash-screen plugin in app.json, 240pt wide), so the handover isn't
// visible. The animation's images are the middle half of that one.
const LOGO_SIZE = 120;
const EXIT_MS = 300;

// The native launch screen is dark in both themes, so this is too.
const palette = Colors.dark;

const STEPS = [
  { afterMs: 0, text: "devsgram start" },
  { afterMs: 4000, text: "connecting to the server" },
  { afterMs: 15000, text: "still connecting, hang tight" },
  // Longer than a sleeping server takes to start.
  { afterMs: 75000, text: "no answer yet, check your internet" },
];
const TYPE_MS = 35;

/** A shell prompt that types out what the app is waiting for. */
function StatusLine({ animated }: { animated: boolean }) {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(0);
  const cursor = useSharedValue(1);
  const cursorStyle = useAnimatedStyle(() => ({ opacity: cursor.value }));
  const { text } = STEPS[step];

  useEffect(() => {
    const timers = STEPS.slice(1).map(({ afterMs }, i) =>
      setTimeout(() => {
        setStep(i + 1);
        setTyped(0);
      }, afterMs),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (!animated || typed >= text.length) return;
    const timer = setTimeout(() => setTyped((n) => n + 1), TYPE_MS);
    return () => clearTimeout(timer);
  }, [animated, typed, text]);

  useEffect(() => {
    if (!animated) return;
    cursor.set(withRepeat(withTiming(0, { duration: 500, easing: Easing.steps(2) }), -1, true));
  }, [animated, cursor]);

  return (
    <View style={styles.statusLine}>
      <ThemedText type="mono" style={styles.prompt}>
        $
      </ThemedText>
      <ThemedText type="mono" style={styles.statusText}>
        {animated ? text.slice(0, typed) : text}
      </ThemedText>
      <Animated.View style={[styles.cursor, cursorStyle]} />
    </View>
  );
}

type Props = {
  /** The app underneath is ready to be shown. */
  ready: boolean;
  /** The loader has finished leaving and can be removed. */
  onFinished: () => void;
};

/**
 * Covers the app from the native launch screen until the saved session has
 * been checked, which can take a while when the server is starting up.
 */
export function LaunchLoader({ ready, onFinished }: Props) {
  const reducedMotion = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  const exit = useSharedValue(0);

  const onDrawn = useCallback(() => {
    setDrawn(true);
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // A logo that never reports itself drawn must not keep the app covered.
  useEffect(() => {
    const timer = setTimeout(onDrawn, 1500);
    return () => clearTimeout(timer);
  }, [onDrawn]);

  useEffect(() => {
    if (!ready || !drawn) return;
    exit.set(
      withTiming(
        1,
        { duration: EXIT_MS, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never },
        () => scheduleOnRN(onFinished),
      ),
    );
  }, [ready, drawn, exit, onFinished]);

  const exitStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));

  return (
    <Animated.View
      style={[styles.container, exitStyle]}
      needsOffscreenAlphaCompositing
      pointerEvents={ready ? "none" : "auto"}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading devsgram"
    >
      <StatusBar style="light" />
      <LogoAnimation size={LOGO_SIZE} animated={!reducedMotion} onDrawn={onDrawn} />
      <View style={styles.status}>
        <StatusLine animated={!reducedMotion} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.background,
  },
  // Out of the layout flow so the logo stays exactly centred.
  status: {
    position: "absolute",
    top: "50%",
    marginTop: 84,
  },
  statusLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  prompt: {
    color: palette.tint,
  },
  statusText: {
    color: palette.textMuted,
  },
  cursor: {
    width: 7,
    height: 15,
    marginLeft: -4,
    backgroundColor: palette.textMuted,
  },
});
