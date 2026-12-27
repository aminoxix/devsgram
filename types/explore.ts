import type { Commit } from "./commit";
import type { Loop } from "./loop";

// What GET /search/explore returns -- commits and loops merged server-side
// and already sorted by createdAt, each tagged with `kind` so the grid can
// pick the right tile (thumbnail field, play-icon overlay) without a type
// test against the item's other fields.
export type ExploreItem = ({ kind: "commit" } & Commit) | ({ kind: "loop" } & Loop);
