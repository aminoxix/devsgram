import { describe, expect, it } from "@jest/globals";

import { adSlotCount, interleaveAds } from "../interleave";

const rule = { firstAfter: 2, every: 3, max: 2 };
const shape = (rows: ReturnType<typeof interleaveAds<number, string>>) =>
  rows.map((r) => (r.type === "ad" ? `ad${r.slot}:${r.ad}` : r.item));

describe("adSlotCount", () => {
  it("has no slots until there's an item after the first ad position", () => {
    expect(adSlotCount(0, rule)).toBe(0);
    expect(adSlotCount(2, rule)).toBe(0);
    expect(adSlotCount(3, rule)).toBe(1);
  });

  it("adds a slot every `every` items and stops at `max`", () => {
    expect(adSlotCount(5, rule)).toBe(1);
    expect(adSlotCount(6, rule)).toBe(2);
    expect(adSlotCount(100, rule)).toBe(2);
  });
});

describe("interleaveAds", () => {
  it("puts ads between items at their slots", () => {
    expect(shape(interleaveAds([1, 2, 3, 4, 5, 6, 7], rule, ["a", "b"]))).toEqual([
      1, 2, "ad0:a", 3, 4, 5, "ad1:b", 6, 7,
    ]);
  });

  it("never ends a list with an ad", () => {
    expect(shape(interleaveAds([1, 2], rule, ["a"]))).toEqual([1, 2]);
    expect(shape(interleaveAds([1, 2, 3, 4, 5], rule, ["a", "b"]))).toEqual([1, 2, "ad0:a", 3, 4, 5]);
  });

  it("skips slots whose ad hasn't loaded, keeping later slot numbers", () => {
    expect(shape(interleaveAds([1, 2, 3, 4, 5, 6, 7], rule, [undefined, "b"]))).toEqual([
      1, 2, 3, 4, 5, "ad1:b", 6, 7,
    ]);
  });

  it("ignores ads beyond `max`", () => {
    expect(shape(interleaveAds([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rule, ["a", "b", "c"]))).toEqual([
      1, 2, "ad0:a", 3, 4, 5, "ad1:b", 6, 7, 8, 9, 10,
    ]);
  });

  it("returns the items untouched with no ads", () => {
    expect(shape(interleaveAds([1, 2, 3, 4], rule, []))).toEqual([1, 2, 3, 4]);
  });
});
