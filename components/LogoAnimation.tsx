import { useEffect, useRef } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

// The app logo with its pink shade travelling round the squares, like a light
// passing over the surface. Built from four images of the same 512px square:
//
//   base    the logo's own colours, spread past its edges
//   blue    the same with the pink taken out, as the surface the light crosses
//   light   the pink light, resting on the corner that is pink in the logo
//   cutout  the background, with the logo's shapes cut out of it, on top
//
// At rest it is the logo on the native launch screen, so that handover can't
// be seen. Drag round the logo to push the light, flick to spin it, tap to
// set off the flash square.
const BASE = require("../assets/images/logo/base.png");
const BLUE = require("../assets/images/logo/blue.png");
const LIGHT = require("../assets/images/logo/light.png");
const CUTOUT = require("../assets/images/logo/cutout.png");
const IMAGE_COUNT = 4;

// Positions inside the 512px square. The lit area stops short of the cut-out's
// edges, where colour would otherwise show through when the logo tilts.
const LIT = { left: 9, top: 9, right: 503, bottom: 503 };
const INNER = { left: 83, top: 94, right: 436, bottom: 421 };
const FLASH = { left: 377, top: 113, right: 424, bottom: 161 };

const IDLE_SPEED = 2.6; // radians per second, about 2.4s a lap
const MAX_SPEED = 24;
/** How far the light on the inner square trails the outer one, in radians. */
const INNER_LAG = 0.5;
const MAX_TILT = 0.3;

function place(box: typeof INNER, size: number) {
  const scale = size / 512;
  return {
    position: "absolute" as const,
    left: box.left * scale,
    top: box.top * scale,
    width: (box.right - box.left) * scale,
    height: (box.bottom - box.top) * scale,
  };
}

type LightProps = {
  size: number;
  angle: SharedValue<number>;
  shine: SharedValue<number>;
  lag?: number;
};

/** The light, turned about the logo's centre and big enough to cover it at any angle. */
function Light({ size, angle, shine, lag = 0 }: LightProps) {
  const lit = size * Math.SQRT2;
  const style = useAnimatedStyle(() => ({
    opacity: shine.value,
    transform: [{ rotate: `${angle.value - lag * shine.value}rad` }],
  }));
  return (
    <Animated.View
      style={[{ position: "absolute", left: (size - lit) / 2, top: (size - lit) / 2, width: lit, height: lit }, style]}
    >
      <Image source={LIGHT} style={styles.fill} fadeDuration={0} />
    </Animated.View>
  );
}

type Props = {
  /** Side of the square the images cover; the logo fills about 91% of it. */
  size: number;
  /** Off for reduced motion: the logo then stays still. */
  animated: boolean;
  /** Called once the logo is on screen. */
  onDrawn: () => void;
};

export function LogoAnimation({ size, animated, onDrawn }: Props) {
  const angle = useSharedValue(0);
  const speed = useSharedValue(0);
  const held = useSharedValue(false);
  const lastTouch = useSharedValue(0);
  const shine = useSharedValue(0);
  const flash = useSharedValue(0);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const pending = useRef(IMAGE_COUNT);

  const { setActive } = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (held.value) return;
    const seconds = Math.min(timeSincePreviousFrame ?? 16, 64) / 1000;
    // Any spin given by hand wears off back to the idle pace.
    speed.set(speed.value + (IDLE_SPEED - speed.value) * Math.min(1, seconds * 1.4));
    angle.set(angle.value + speed.value * seconds);
  }, false);

  useEffect(() => {
    if (!animated) return;
    shine.set(withTiming(1, { duration: 700 }));
    setActive(true);
    return () => setActive(false);
  }, [animated, shine, setActive]);

  const onLoadEnd = () => {
    pending.current -= 1;
    if (pending.current === 0) onDrawn();
  };

  const lean = (x: number, y: number) => {
    "worklet";
    const clamp = (v: number) => Math.min(1, Math.max(-1, v));
    tiltY.set(withSpring(clamp((x / size) * 2 - 1) * MAX_TILT));
    tiltX.set(withSpring(clamp(1 - (y / size) * 2) * MAX_TILT));
  };

  const drag = Gesture.Pan()
    .enabled(animated)
    .minDistance(4)
    .hitSlop(40)
    .onStart((e) => {
      held.set(true);
      speed.set(0);
      lastTouch.set(Math.atan2(e.y - size / 2, e.x - size / 2));
      lean(e.x, e.y);
    })
    .onUpdate((e) => {
      const touch = Math.atan2(e.y - size / 2, e.x - size / 2);
      // The short way round, so crossing from +180 to -180 degrees isn't a full turn.
      const moved = Math.atan2(Math.sin(touch - lastTouch.value), Math.cos(touch - lastTouch.value));
      lastTouch.set(touch);
      angle.set(angle.value + moved);
      lean(e.x, e.y);
    })
    .onEnd((e) => {
      // The part of the flick that goes round the logo rather than across it.
      const x = e.x - size / 2;
      const y = e.y - size / 2;
      const radius = Math.max(Math.hypot(x, y), size / 4);
      const spin = (x * e.velocityY - y * e.velocityX) / (radius * radius);
      speed.set(Math.min(MAX_SPEED, Math.max(-MAX_SPEED, spin)));
    })
    .onFinalize(() => {
      held.set(false);
      tiltX.set(withSpring(0));
      tiltY.set(withSpring(0));
    });

  const tap = Gesture.Tap()
    .enabled(animated)
    .hitSlop(20)
    .onEnd((e) => {
      flash.set(withSequence(withTiming(1, { duration: 50 }), withDelay(60, withTiming(0, { duration: 500 }))));
      speed.set(Math.min(MAX_SPEED, speed.value + 9));
      lean(e.x, e.y);
      tiltX.set(withDelay(120, withSpring(0)));
      tiltY.set(withDelay(120, withSpring(0)));
    });

  const tiltStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 600 }, { rotateX: `${tiltX.value}rad` }, { rotateY: `${tiltY.value}rad` }],
  }));
  const restingStyle = useAnimatedStyle(() => ({ opacity: 1 - shine.value }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: flash.value * 0.8,
    transform: [{ scale: 1.15 + (1 - flash.value) * 1.4 }],
  }));

  const square = { width: size, height: size };
  // Lines a full-size image up inside a clip that shows only part of it.
  const inset = (box: typeof INNER) => {
    const { left, top } = place(box, size);
    return { position: "absolute" as const, left: -left, top: -top };
  };
  const flashBox = place(FLASH, size);

  return (
    <GestureDetector gesture={Gesture.Exclusive(drag, tap)}>
      <Animated.View style={[square, tiltStyle]}>
        <View style={[place(LIT, size), styles.clip]}>
          <View style={[square, inset(LIT)]}>
            <Image source={BLUE} style={square} fadeDuration={0} onLoadEnd={onLoadEnd} />
            <Light size={size} angle={angle} shine={shine} />
            <View style={[place(INNER, size), styles.clip]}>
              <View style={[square, inset(INNER)]}>
                <Image source={BLUE} style={square} fadeDuration={0} onLoadEnd={onLoadEnd} />
                <Light size={size} angle={angle} shine={shine} lag={INNER_LAG} />
              </View>
            </View>
            <Animated.View style={[StyleSheet.absoluteFill, restingStyle]}>
              <Image source={BASE} style={square} fadeDuration={0} onLoadEnd={onLoadEnd} />
            </Animated.View>
            <Animated.View style={[flashBox, styles.flash, flashStyle]} />
          </View>
        </View>
        <Image source={CUTOUT} style={[square, styles.cutout]} fadeDuration={0} onLoadEnd={onLoadEnd} />
        <Animated.View style={[flashBox, styles.ring, ringStyle]} />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: "hidden",
  },
  fill: {
    width: "100%",
    height: "100%",
  },
  flash: {
    backgroundColor: "#fff",
  },
  cutout: {
    position: "absolute",
  },
  ring: {
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#fff",
  },
});
