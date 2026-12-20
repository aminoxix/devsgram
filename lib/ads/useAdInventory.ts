import type { AdPlacement } from "./config";
import type { LoadedAd } from "./types";

const NONE: (LoadedAd | undefined)[] = [];

// Web: never any ads. The native version is useAdInventory.native.ts.
export function useAdInventory(_placement: AdPlacement, _slots: number): (LoadedAd | undefined)[] {
  return NONE;
}

// Web: nothing to preload.
export function usePreloadAds(_placement: AdPlacement, _itemCount: number): void {}
