import { useMemo } from "react";

import { AD_SLOT_RULES, type AdPlacement } from "./config";
import { adSlotCount, interleaveAds, type Slotted } from "./interleave";
import type { LoadedAd } from "./types";
import { useAdInventory } from "./useAdInventory";

export type AdRow<T> = Slotted<T, LoadedAd>;

/**
 * `items` with this placement's ads mixed in, ready to hand to a list. Rows
 * are `{ type: "item", item }` or `{ type: "ad", slot, ad }`; key ad rows by
 * slot (see adRowKey) so they keep their identity as more ads load.
 *
 * On the web, or whenever ads can't be shown, every row is an item.
 */
export function useInterleavedAds<T>(placement: AdPlacement, items: readonly T[]): AdRow<T>[] {
  const rule = AD_SLOT_RULES[placement];
  const ads = useAdInventory(placement, adSlotCount(items.length, rule));
  return useMemo(() => interleaveAds(items, rule, ads), [items, rule, ads]);
}

export function adRowKey(placement: AdPlacement, slot: number): string {
  return `ad:${placement}:${slot}`;
}
