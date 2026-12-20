import { Platform } from "react-native";

import type { LoadedAd } from "./types";

// Everything tunable about ads lives here: where they go, how often, and
// which ad units fill them. Screens never pick numbers or IDs themselves, so
// changing frequency, adding a placement or swapping in real IDs is a change
// to this file (or to env vars), not to the screens.

export type AdPlacement = "feed" | "discover" | "stories";

export type SlotRule = {
  /** The first ad goes after this many items. */
  firstAfter: number;
  /** Then one more ad after every this many items. */
  every: number;
  /** Never more than this many ads in one list. */
  max: number;
};

export const AD_SLOT_RULES: Record<AdPlacement, SlotRule> = {
  // After posts 6, 12, 18, ...
  feed: { firstAfter: 6, every: 6, max: 5 },
  // Grid of 3 columns: after 9 tiles (start of row 4), then every 5 rows.
  discover: { firstAfter: 9, every: 15, max: 4 },
  // Between people: after the first person's stories (usually your own),
  // then after every 4th person.
  stories: { firstAfter: 1, every: 4, max: 3 },
};

/**
 * How long a sponsored story stays up: as long as a photo story, or as long
 * as its video if that's longer, up to 15 seconds.
 */
export function storyAdDurationMs(ad: LoadedAd): number {
  const media = ad.mediaContent;
  const videoMs = media?.hasVideoContent ? media.duration * 1000 : 0;
  return Math.min(Math.max(5000, videoMs), 15000);
}

/**
 * Loaded native ads shouldn't be shown more than an hour after loading
 * (Google's guidance). Older ones are dropped and replaced.
 */
export const AD_MAX_AGE_MS = 55 * 60 * 1000;

// Off switch for every placement, e.g. to pull ads from a build quickly.
export const ADS_ENABLED = process.env.EXPO_PUBLIC_ADS_ENABLED !== "false";

// Development builds always use Google's sample ad units: clicking real ads
// while testing counts as invalid traffic and can get the AdMob account
// suspended. EXPO_PUBLIC_ADS_TEST_MODE=true does the same for a release
// build handed to testers.
const USE_SAMPLE_UNITS = __DEV__ || process.env.EXPO_PUBLIC_ADS_TEST_MODE === "true";

// Google's public sample native ad unit, which fills with a test ad. Every
// placement uses the same one: Google's separate native *video* sample often
// returns "no ad to show", which would leave story ads untestable.
const SAMPLE_NATIVE_UNIT = { ios: "ca-app-pub-3940256099942544/3986624511", android: "ca-app-pub-3940256099942544/2247696110" };
const SAMPLE_UNITS: Record<AdPlacement, { ios: string; android: string }> = {
  feed: SAMPLE_NATIVE_UNIT,
  discover: SAMPLE_NATIVE_UNIT,
  stories: SAMPLE_NATIVE_UNIT,
};

// One AdMob native unit per placement and platform, so each reports
// separately and Meta (or any other network) can be mediated per placement.
// Written out in full because Expo only inlines EXPO_PUBLIC_ variables that
// are referenced literally.
const REAL_UNITS: Record<AdPlacement, { ios?: string; android?: string }> = {
  feed: {
    ios: process.env.EXPO_PUBLIC_ADMOB_FEED_IOS,
    android: process.env.EXPO_PUBLIC_ADMOB_FEED_ANDROID,
  },
  discover: {
    ios: process.env.EXPO_PUBLIC_ADMOB_DISCOVER_IOS,
    android: process.env.EXPO_PUBLIC_ADMOB_DISCOVER_ANDROID,
  },
  stories: {
    ios: process.env.EXPO_PUBLIC_ADMOB_STORIES_IOS,
    android: process.env.EXPO_PUBLIC_ADMOB_STORIES_ANDROID,
  },
};

/**
 * The ad unit for a placement on this platform, or null when there's none:
 * on the web, or in a release build whose real unit ID isn't set (so a
 * misconfigured build shows no ads rather than test ads).
 */
export function adUnitIdFor(placement: AdPlacement): string | null {
  if (!ADS_ENABLED || (Platform.OS !== "ios" && Platform.OS !== "android")) return null;
  const units = USE_SAMPLE_UNITS ? SAMPLE_UNITS[placement] : REAL_UNITS[placement];
  return units[Platform.OS] || null;
}

/** Whether any placement can show ads in this build. */
export function anyAdUnitConfigured(): boolean {
  return (Object.keys(AD_SLOT_RULES) as AdPlacement[]).some((p) => adUnitIdFor(p) !== null);
}

/**
 * Debug-only: pretend the device is in a region with consent rules, to see
 * the consent form in a simulator. One of EEA, NOT_EEA, REGULATED_US_STATE.
 * Ignored outside development builds.
 */
export const DEBUG_CONSENT_GEOGRAPHY = __DEV__ ? process.env.EXPO_PUBLIC_ADS_DEBUG_GEOGRAPHY : undefined;
