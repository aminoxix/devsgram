// Everything the rest of the app uses for ads. Screens import from here and
// from components/ads, never from the ad SDK, so the SDK (and which networks
// it mediates) can change without touching them.
export { AdsProvider } from "./AdsProvider";
export { useAds } from "./context";
export { AD_SLOT_RULES, storyAdDurationMs, type AdPlacement } from "./config";
export { adRowKey, useInterleavedAds, type AdRow } from "./useInterleavedAds";
export { usePreloadAds } from "./useAdInventory";
export type { LoadedAd } from "./types";
