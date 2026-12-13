import type { Post } from "./post";
import type { Reel } from "./reel";

// What GET /search/explore returns -- posts and reels merged server-side
// and already sorted by createdAt, each tagged with `kind` so the grid can
// pick the right tile (thumbnail field, play-icon overlay) without a type
// test against the item's other fields.
export type ExploreItem = ({ kind: "post" } & Post) | ({ kind: "reel" } & Reel);
