import type { ReactNode } from "react";

// Web: the ad SDK has no web version, so there are no ads and nothing to set
// up. The native setup is in AdsProvider.native.tsx.
export function AdsProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
