import type { SlotRule } from "./config";

export type Slotted<T, A> = { type: "item"; item: T } | { type: "ad"; slot: number; ad: A };

/**
 * How many ad slots a list of `itemCount` items has room for. Ads only go
 * between two items, never after the last one, so a short list may have none.
 */
export function adSlotCount(itemCount: number, rule: SlotRule): number {
  if (itemCount <= rule.firstAfter) return 0;
  return Math.min(rule.max, 1 + Math.floor((itemCount - rule.firstAfter - 1) / rule.every));
}

/**
 * Mixes ads into a list. `ads[slot]` fills slot `slot`; a slot whose ad
 * hasn't loaded (or never will) is simply left out, so the list never shows
 * an empty placeholder. Slot numbers are stable: an ad loading later slots in
 * at its own position without renumbering the others, which keeps list keys
 * stable too.
 */
export function interleaveAds<T, A>(
  items: readonly T[],
  rule: SlotRule,
  ads: readonly (A | undefined)[],
): Slotted<T, A>[] {
  const out: Slotted<T, A>[] = [];
  const slots = adSlotCount(items.length, rule);
  items.forEach((item, i) => {
    out.push({ type: "item", item });
    const after = i + 1 - rule.firstAfter;
    if (after < 0 || after % rule.every !== 0) return;
    const slot = after / rule.every;
    const ad = slot < slots ? ads[slot] : undefined;
    if (ad !== undefined) out.push({ type: "ad", slot, ad });
  });
  return out;
}
