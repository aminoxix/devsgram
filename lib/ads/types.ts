import type { NativeAd } from "react-native-google-mobile-ads";

// The only place outside lib/ads/*.native.* and components/ads that names the
// ad SDK, and only as a type (so the web bundle never loads it). Screens pass
// LoadedAd around without looking inside it.
export type LoadedAd = NativeAd;

/**
 * pending: consent and SDK setup haven't finished (or nobody is signed in).
 * ready: ads can be requested.
 * unavailable: no ads this session: web, ads switched off or not configured,
 * consent not given, or setup failed.
 */
export type AdsStatus = "pending" | "ready" | "unavailable";

export type AdsContextValue = {
  status: AdsStatus;
  /**
   * The single check every placement goes through. Anything that should
   * hide ads for a person (an ad-free subscription, say) belongs in here,
   * not in the screens.
   */
  canShowAds: boolean;
  /** True where the law requires an in-app way to change ad consent. */
  privacyOptionsRequired: boolean;
  /** Opens the consent form again so the person can change their choice. */
  openPrivacyOptions: () => Promise<void>;
};
