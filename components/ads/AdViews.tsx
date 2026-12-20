import type { LoadedAd } from "@/lib/ads/types";

// Web: no ad SDK, and useAdInventory never returns ads there, so these are
// never actually rendered. They exist so screens import one module on every
// platform. The real views are in AdViews.native.tsx.

export function FeedAdCard(_props: { ad: LoadedAd }) {
  return null;
}

export function DiscoverAdTile(_props: { ad: LoadedAd; size: number }) {
  return null;
}

export function StoryAdSlide(_props: {
  ad: LoadedAd;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  return null;
}
