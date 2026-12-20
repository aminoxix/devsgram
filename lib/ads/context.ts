import { createContext, useContext } from "react";

import type { AdsContextValue } from "./types";

export const NO_ADS: AdsContextValue = {
  status: "unavailable",
  canShowAds: false,
  privacyOptionsRequired: false,
  openPrivacyOptions: async () => {},
};

export const AdsContext = createContext<AdsContextValue>(NO_ADS);

export function useAds(): AdsContextValue {
  return useContext(AdsContext);
}
