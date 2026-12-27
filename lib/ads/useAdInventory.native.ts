import { useCallback, useEffect, useId, useMemo, useSyncExternalStore } from "react";
import { useFocusEffect } from "expo-router";
import {
  NativeAd,
  NativeAdChoicesPlacement,
  NativeMediaAspectRatio,
  type NativeAdRequestOptions,
} from "react-native-google-mobile-ads";

import { AD_MAX_AGE_MS, AD_SLOT_RULES, adUnitIdFor, type AdPlacement } from "./config";
import { useAds } from "./context";
import { adSlotCount } from "./interleave";
import type { LoadedAd } from "./types";

type Held = { ad: NativeAd; loadedAt: number };

// What each placement asks for. Every placement takes media of any shape:
// asking for only square or tall creatives leaves many requests unfilled,
// and the views already cope (the Discover tile crops to a square, a story
// fits the media to the screen). In stories the "AdChoices" icon goes
// bottom-right, out of the way of the close button.
const REQUEST_OPTIONS: Record<AdPlacement, NativeAdRequestOptions> = {
  feed: { startVideoMuted: true, aspectRatio: NativeMediaAspectRatio.ANY },
  discover: { startVideoMuted: true, aspectRatio: NativeMediaAspectRatio.ANY },
  stories: {
    startVideoMuted: true,
    aspectRatio: NativeMediaAspectRatio.ANY,
    adChoicesPlacement: NativeAdChoicesPlacement.BOTTOM_RIGHT,
  },
};

// After a failed or empty request, wait this long before asking again, so a
// network with nothing to show isn't hammered.
const RETRY_AFTER_MS = 60 * 1000;

/**
 * The loaded ads for one placement, shared by every screen that shows that
 * placement and kept across screens. That's what lets a screen open with an
 * ad already in hand: the story viewer, for one, is only open for seconds,
 * too short to fetch an ad after it opens.
 *
 * Screens say how many slots they have room for (their "demand"); the pool
 * loads one ad at a time up to the largest demand, capped by the placement's
 * max. Ads are destroyed when they get too old to show (checked whenever a
 * screen using them comes into focus) and when ads are switched off (signed
 * out or consent withdrawn), not when a screen closes.
 */
class AdPool {
  private held: Held[] = [];
  private snapshot: NativeAd[] = [];
  private demand = new Map<string, number>();
  private listeners = new Set<() => void>();
  private enabled = false;
  private loading = false;
  private retryAt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly placement: AdPlacement) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  setEnabled(enabled: boolean) {
    if (enabled === this.enabled) return;
    this.enabled = enabled;
    if (enabled) this.fill();
    else this.replace([]);
  }

  setDemand(id: string, slots: number) {
    if (slots > 0) this.demand.set(id, slots);
    else this.demand.delete(id);
    this.fill();
  }

  pruneStale() {
    const now = Date.now();
    const fresh = this.held.filter((h) => now - h.loadedAt <= AD_MAX_AGE_MS);
    if (fresh.length === this.held.length) return;
    this.replace(fresh);
    this.fill();
  }

  private wanted(): number {
    if (!this.enabled) return 0;
    return Math.min(Math.max(0, ...this.demand.values()), AD_SLOT_RULES[this.placement].max);
  }

  private fill() {
    const unitId = adUnitIdFor(this.placement);
    if (!unitId || this.loading || this.held.length >= this.wanted()) return;
    const wait = this.retryAt - Date.now();
    if (wait > 0) {
      this.retryTimer ??= setTimeout(() => {
        this.retryTimer = null;
        this.fill();
      }, wait);
      return;
    }
    this.loading = true;
    NativeAd.createForAdRequest(unitId, REQUEST_OPTIONS[this.placement])
      .then((ad) => {
        // Ads were switched off (signed out, consent withdrawn) while loading.
        if (!this.enabled) {
          ad.destroy();
          return;
        }
        this.replace([...this.held, { ad, loadedAt: Date.now() }]);
      })
      .catch((e) => {
        if (__DEV__) console.warn(`[ads] ${this.placement} ad failed to load`, e);
        this.retryAt = Date.now() + RETRY_AFTER_MS;
      })
      .finally(() => {
        this.loading = false;
        this.fill();
      });
  }

  // Destroys whatever is dropped from the pool and tells subscribers.
  private replace(next: Held[]) {
    this.held.filter((h) => !next.includes(h)).forEach((h) => h.ad.destroy());
    this.held = next;
    this.snapshot = next.map((h) => h.ad);
    this.listeners.forEach((listener) => listener());
  }
}

const pools = new Map<AdPlacement, AdPool>();

function poolFor(placement: AdPlacement): AdPool {
  let pool = pools.get(placement);
  if (!pool) {
    pool = new AdPool(placement);
    pools.set(placement, pool);
  }
  return pool;
}

/**
 * Turns every placement's pool on or off. Called by AdsProvider, which is
 * always mounted, so pools are emptied on sign-out or withdrawn consent even
 * when no screen that shows ads is open.
 */
export function setAdPoolsEnabled(enabled: boolean): void {
  (Object.keys(AD_SLOT_RULES) as AdPlacement[]).forEach((placement) => poolFor(placement).setEnabled(enabled));
}

// Registers this screen's demand on the placement's pool.
function useDemand(placement: AdPlacement, slots: number): AdPool {
  const pool = poolFor(placement);
  const id = useId();

  useEffect(() => {
    pool.setDemand(id, slots);
  }, [pool, id, slots]);

  useEffect(() => () => pool.setDemand(id, 0), [pool, id]);

  useFocusEffect(useCallback(() => pool.pruneStale(), [pool]));

  return pool;
}

/**
 * Loaded native ads for one placement, at most one per slot the list has
 * room for (`slots`, from adSlotCount), indexed by slot and ready for
 * interleaveAds.
 *
 * Which network fills a request (Google, or Meta through mediation) is
 * decided by AdMob; nothing here depends on it.
 */
export function useAdInventory(placement: AdPlacement, slots: number): (LoadedAd | undefined)[] {
  const { canShowAds } = useAds();
  const pool = useDemand(placement, slots);
  const ads = useSyncExternalStore(pool.subscribe, pool.getSnapshot);
  const wanted = canShowAds ? Math.min(slots, AD_SLOT_RULES[placement].max) : 0;
  // Memoized so the interleaved list keeps its identity between renders.
  return useMemo(() => ads.slice(0, wanted), [ads, wanted]);
}

/**
 * Starts loading a placement's ads before the screen that shows them opens,
 * for a list of `itemCount` items. Renders nothing and doesn't re-render
 * when the ads arrive.
 */
export function usePreloadAds(placement: AdPlacement, itemCount: number): void {
  useDemand(placement, adSlotCount(itemCount, AD_SLOT_RULES[placement]));
}
