import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import mobileAds, {
  AdsConsent,
  AdsConsentDebugGeography,
  AdsConsentPrivacyOptionsRequirementStatus,
  MaxAdContentRating,
  type AdsConsentInfo,
  type AdsConsentInfoOptions,
} from "react-native-google-mobile-ads";
import { setAdvertiserTrackingEnabled } from "@react-native-google-mobile-ads/facebook";
import { requestTrackingPermissionsAsync } from "expo-tracking-transparency";

import { useAuth } from "@/contexts/AuthContext";
import { anyAdUnitConfigured, DEBUG_CONSENT_GEOGRAPHY } from "./config";
import { AdsContext } from "./context";
import { setAdPoolsEnabled } from "./useAdInventory.native";
import type { AdsContextValue, AdsStatus } from "./types";

function consentOptions(): AdsConsentInfoOptions {
  if (!DEBUG_CONSENT_GEOGRAPHY) return {};
  const geography = AdsConsentDebugGeography[DEBUG_CONSENT_GEOGRAPHY as keyof typeof AdsConsentDebugGeography];
  return geography === undefined ? {} : { debugGeography: geography };
}

function needsPrivacyOptions(info: AdsConsentInfo): boolean {
  return info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
}

// devsgram is for ages 13 and up (see the Terms), so no ads rated for
// mature audiences.
const REQUEST_CONFIGURATION = { maxAdContentRating: MaxAdContentRating.T };

// Order matters and follows Google's and Meta's guidance:
//   1. Google's consent form (shown only where the law requires it: EEA, UK,
//      Switzerland and some US states). Ads are requested only if it allows.
//   2. Apple's tracking prompt on iOS. Saying no still shows ads, just not
//      personalised by tracking.
//   3. Tell Meta's SDK the tracking answer, then start the Google SDK, which
//      also starts the mediated networks.
async function initializeAds(): Promise<{ status: AdsStatus; privacyOptionsRequired: boolean }> {
  const info = await AdsConsent.gatherConsent(consentOptions());
  const privacyOptionsRequired = needsPrivacyOptions(info);
  if (!info.canRequestAds) return { status: "unavailable", privacyOptionsRequired };

  let tracking = false;
  if (Platform.OS === "ios") {
    tracking = (await requestTrackingPermissionsAsync()).status === "granted";
  }
  setAdvertiserTrackingEnabled(tracking);
  await mobileAds().setRequestConfiguration(REQUEST_CONFIGURATION);
  await mobileAds().initialize();
  return { status: "ready", privacyOptionsRequired };
}

// The consent form and Apple's tracking prompt can only appear over a settled
// screen in the foreground. Right after sign-in the app is still switching
// screens and iOS may be showing its "Save password?" sheet, so wait for that
// to finish, and try again a few times if a prompt still can't be shown.
const RETRY_DELAYS_MS = [3_000, 15_000, 60_000];
const SETTLE_MS = 1_500;

function whenSettled(): Promise<void> {
  return new Promise((resolve) => {
    const settle = () => setTimeout(resolve, SETTLE_MS);
    if (AppState.currentState === "active") {
      settle();
      return;
    }
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      sub.remove();
      settle();
    });
  });
}

// Starts ads once someone is signed in (the placements are all behind sign-in,
// and it keeps the consent and tracking prompts off the sign-up screens).
// Runs once per app launch; signing out and in again doesn't re-prompt.
export function AdsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [status, setStatus] = useState<AdsStatus>("pending");
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const started = useRef(false);
  const initialized = useRef(false);

  useEffect(() => {
    if (!user || started.current) return;
    started.current = true;
    if (!anyAdUnitConfigured()) {
      setStatus("unavailable");
      return;
    }
    let attempt = 0;
    const run = async () => {
      await whenSettled();
      try {
        const result = await initializeAds();
        initialized.current = result.status === "ready";
        setPrivacyOptionsRequired(result.privacyOptionsRequired);
        setStatus(result.status);
      } catch (e) {
        if (attempt < RETRY_DELAYS_MS.length) {
          setTimeout(run, RETRY_DELAYS_MS[attempt++]);
          return;
        }
        console.warn("[ads] setup failed", e);
        setStatus("unavailable");
      }
    };
    run();
  }, [user]);

  const openPrivacyOptions = useCallback(async () => {
    try {
      const info = await AdsConsent.showPrivacyOptionsForm();
      setPrivacyOptionsRequired(needsPrivacyOptions(info));
      if (!info.canRequestAds) {
        setStatus("unavailable");
        return;
      }
      if (!initialized.current) {
        await mobileAds().setRequestConfiguration(REQUEST_CONFIGURATION);
        await mobileAds().initialize();
        initialized.current = true;
      }
      setStatus("ready");
    } catch (e) {
      console.warn("[ads] privacy options failed", e);
    }
  }, []);

  const canShowAds = status === "ready" && !!user;
  useEffect(() => {
    setAdPoolsEnabled(canShowAds);
  }, [canShowAds]);

  const value = useMemo<AdsContextValue>(
    () => ({
      status,
      canShowAds,
      privacyOptionsRequired,
      openPrivacyOptions,
    }),
    [status, canShowAds, privacyOptionsRequired, openPrivacyOptions],
  );

  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
}
